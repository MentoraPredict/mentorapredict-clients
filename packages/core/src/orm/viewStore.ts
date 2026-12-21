import { CUSTOM_MODULE, CUSTOM_PRIORITY, type Edit } from './viewEdit'
import type { ViewRegistry } from './viewRegistry'
import { changesToXml, parseChangesXml } from './viewXml'
import type { ViewExtension } from './views'

/** One saved state of the changes of a view, to compare it with the current one and to go back to it. */
export interface ViewVersion {
  id: string
  view: string
  /** When it was saved, as an ISO date. */
  at: string
  /** What happened to the view to make this version, in words. */
  note: string
  /** The changes of the view at that moment, as the XML that the code tab shows. */
  xml: string
}

/** Everything that a person customizes: the changes that apply now and the versions that were saved on the way. */
export interface ViewState {
  changes: ViewExtension[]
  /** The latest first. */
  versions: ViewVersion[]
}

/**
 * Where the changes that a person makes to the views, and their versions, are kept. Today it is the browser;
 * the day the server has `GetViews` and `SaveView`, another store with the same two functions keeps them
 * there, as Odoo keeps its views in the database, and nothing else changes.
 */
export interface ViewStore {
  load(): ViewState
  save(state: ViewState): void
}

export function createMemoryViewStore(initial: Partial<ViewState> = {}): ViewStore {
  let kept: ViewState = { changes: [...(initial.changes ?? [])], versions: [...(initial.versions ?? [])] }
  return {
    load: () => ({ changes: [...kept.changes], versions: [...kept.versions] }),
    save: (state) => void (kept = { changes: [...state.changes], versions: [...state.versions] }),
  }
}

const isChange = (value: unknown): value is ViewExtension =>
  typeof value === 'object' && value !== null && typeof (value as ViewExtension).view === 'string' && Array.isArray((value as ViewExtension).ops)

const isVersion = (value: unknown): value is ViewVersion =>
  typeof value === 'object' &&
  value !== null &&
  ['id', 'view', 'at', 'note', 'xml'].every((name) => typeof (value as Record<string, unknown>)[name] === 'string')

/**
 * Keeps the changes and the versions as JSON in a place like `localStorage`. What cannot be read is left out,
 * so a damaged value never breaks the application. A list of changes alone, as an earlier version saved it,
 * is still read.
 */
export function createStorageViewStore(
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined,
  key = 'mentorapredict.views.custom',
): ViewStore {
  if (!storage) return createMemoryViewStore()
  return {
    load() {
      try {
        const data: unknown = JSON.parse(storage.getItem(key) ?? '[]')
        if (Array.isArray(data)) return { changes: data.filter(isChange), versions: [] }
        const { changes, versions } = (data ?? {}) as Partial<Record<keyof ViewState, unknown>>
        return {
          changes: Array.isArray(changes) ? changes.filter(isChange) : [],
          versions: Array.isArray(versions) ? versions.filter(isVersion) : [],
        }
      } catch {
        return { changes: [], versions: [] }
      }
    },
    save(state) {
      try {
        storage.setItem(key, JSON.stringify(state))
      } catch {
        // A full or blocked storage only means that the changes last until the page closes.
      }
    },
  }
}

let counter = 0
const defaultId = () => `c${Date.now().toString(36)}${(counter += 1).toString(36)}`

/** How many versions of one view are kept. The oldest ones are dropped first. */
export const MAX_VERSIONS = 30

/**
 * The changes that a person makes from the application: they are added to the registry as the module
 * `custom`, after every other module, and kept in the store. `Edit`s come from `viewEdit.ts`. Every change
 * to a view also saves a version of its changes, so that a wrong edit can be compared with what was there
 * before and taken back (see `versionsOf` and `restore`).
 */
export function createCustomizations(
  registry: ViewRegistry,
  store: ViewStore,
  newId: () => string = defaultId,
  now: () => Date = () => new Date(),
) {
  const own = (change: ViewExtension): ViewExtension => ({
    ...change,
    id: change.id ?? newId(),
    module: CUSTOM_MODULE,
    priority: CUSTOM_PRIORITY,
    active: change.active !== false,
  })
  const make = (edit: Edit): ViewExtension => own({ ...edit, module: CUSTOM_MODULE })
  const all = () => registry.ofModule(CUSTOM_MODULE)
  const xmlOf = (view: string, list: readonly ViewExtension[]) => changesToXml(view, list.filter((change) => change.view === view))

  const loaded = store.load()
  let versions = loaded.versions
  registry.replace(CUSTOM_MODULE, loaded.changes.map(own))

  function remember(view: string, before: string, after: string, note: string) {
    const latest = versions.find((version) => version.view === view)
    const fresh: ViewVersion[] = []
    // The first time that a view changes, the state before it is kept too, so that it can be gone back to.
    if (!latest && before !== after) {
      fresh.push({ id: newId(), view, at: now().toISOString(), note: before === xmlOf(view, []) ? 'Como la dejaron los módulos' : 'Antes de los cambios guardados', xml: before })
    }
    if (after !== (latest?.xml ?? before)) fresh.push({ id: newId(), view, at: now().toISOString(), note, xml: after })
    if (fresh.length === 0) return
    // Latest first: the newest version goes in front of the baseline.
    let seen = 0
    versions = [...fresh.reverse(), ...versions].filter((version) => version.view !== view || (seen += 1) <= MAX_VERSIONS)
  }

  function commit(list: readonly ViewExtension[], view: string, note: string) {
    const before = xmlOf(view, all())
    registry.replace(CUSTOM_MODULE, list)
    remember(view, before, xmlOf(view, list), note)
    store.save({ changes: [...list], versions })
  }

  function replaceView(view: string, edits: readonly Edit[], note = 'Se aplicó el texto de los cambios') {
    commit([...all().filter((change) => change.view !== view), ...edits.map(make)], view, note)
  }

  return {
    /** The changes that a person made to one view, in the order that they apply. */
    of: (view: string) => all().filter((change) => change.view === view),
    /** Adds a change, after the ones that are already there. */
    add(edit: Edit, note = edit.name): ViewExtension {
      const change = make(edit)
      commit([...all(), change], change.view, note)
      return change
    },
    /** Turns a change on or off without losing it. */
    setActive(id: string, active: boolean) {
      const found = all().find((change) => change.id === id)
      if (!found) return
      commit(
        all().map((change) => (change.id === id ? { ...change, active } : change)),
        found.view,
        `${active ? 'Se activó' : 'Se desactivó'} «${found.name ?? found.id}»`,
      )
    },
    remove(id: string) {
      const found = all().find((change) => change.id === id)
      if (!found) return
      commit(
        all().filter((change) => change.id !== id),
        found.view,
        `Se eliminó «${found.name ?? found.id}»`,
      )
    },
    /** Back to the view as its module made it, as "Reset view" of Odoo. */
    reset: (view: string) =>
      commit(
        all().filter((change) => change.view !== view),
        view,
        'Se restableció la vista',
      ),
    /** Swaps all the changes of one view for a new list, as the code tab does. */
    replaceView,
    /** The versions saved for one view, the latest first. */
    versionsOf: (view: string) => versions.filter((version) => version.view === view),
    /**
     * Goes back to a saved version. It is a change like any other: it saves a new version, so going back can
     * be undone too. It fails, and changes nothing, when the text of that version no longer fits the view.
     */
    restore(versionId: string): { ok: true } | { ok: false; errors: string[] } {
      const version = versions.find((candidate) => candidate.id === versionId)
      const base = version && registry.base(version.view)
      if (!version || !base) return { ok: false, errors: ['Esa versión ya no existe.'] }
      const parsed = parseChangesXml(version.xml, base)
      if (!parsed.ok) return parsed
      replaceView(version.view, parsed.changes, `Se volvió a la versión «${version.note}»`)
      return { ok: true }
    },
    /** Takes back every change of every view, and forgets the versions. */
    clear() {
      versions = []
      registry.replace(CUSTOM_MODULE, [])
      store.save({ changes: [], versions })
    },
  }
}

export type Customizations = ReturnType<typeof createCustomizations>
