import { describe, expect, it } from 'vitest'
import { USER_FORM_VIEW, USER_LIST_VIEW } from '../identity/userViews'
import { CUSTOM_MODULE, type Edit } from './viewEdit'
import { createViewRegistry } from './viewRegistry'
import { MAX_VERSIONS, createCustomizations, createMemoryViewStore, createStorageViewStore, type ViewVersion } from './viewStore'

const FORM = USER_FORM_VIEW.id

const memory = () => {
  const kept = new Map<string, string>()
  return { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) }
}

const hide = (name: string, target = 'surname'): Edit => ({ view: FORM, name, ops: [{ op: 'modify', target, attrs: { invisible: true } }] })

describe('the store in the browser', () => {
  const change = { view: 'v', module: CUSTOM_MODULE, id: 'a', ops: [] }
  const version: ViewVersion = { id: 'x', view: 'v', at: '2026-12-12T10:00:00.000Z', note: 'n', xml: '<view id="v"/>' }

  it('keeps the changes and the versions as JSON and reads them back', () => {
    const storage = memory()
    createStorageViewStore(storage).save({ changes: [change], versions: [version] })
    expect(createStorageViewStore(storage).load()).toEqual({ changes: [change], versions: [version] })
  })

  it('still reads a list of changes alone, as an earlier version saved it', () => {
    const storage = memory()
    storage.setItem('mentorapredict.views.custom', JSON.stringify([change]))
    expect(createStorageViewStore(storage).load()).toEqual({ changes: [change], versions: [] })
  })

  it('leaves out what cannot be read, so that a damaged value never breaks the application', () => {
    const storage = memory()
    const empty = { changes: [], versions: [] }
    storage.setItem('mentorapredict.views.custom', 'no es json')
    expect(createStorageViewStore(storage).load()).toEqual(empty)
    storage.setItem('mentorapredict.views.custom', JSON.stringify({ changes: [change, { view: 3 }, null, 'x'], versions: [version, { id: 1 }, 'y'] }))
    expect(createStorageViewStore(storage).load()).toEqual({ changes: [change], versions: [version] })
    storage.setItem('mentorapredict.views.custom', '{"a":1}')
    expect(createStorageViewStore(storage).load()).toEqual(empty)
    storage.setItem('mentorapredict.views.custom', 'null')
    expect(createStorageViewStore(storage).load()).toEqual(empty)
  })

  it('does not fail when the storage is full or blocked, or when there is none', () => {
    const blocked = { getItem: () => null, setItem: () => { throw new Error('full') } }
    expect(() => createStorageViewStore(blocked).save({ changes: [change], versions: [] })).not.toThrow()
    const none = createStorageViewStore(undefined)
    none.save({ changes: [change], versions: [version] })
    expect(none.load()).toEqual({ changes: [change], versions: [version] })
  })
})

describe('the versions of the changes of a view', () => {
  const setup = () => {
    const registry = createViewRegistry([USER_FORM_VIEW, USER_LIST_VIEW])
    const store = createMemoryViewStore()
    let ids = 0
    let minute = 0
    const customizations = createCustomizations(registry, store, () => `id${(ids += 1)}`, () => new Date(Date.UTC(2026, 11, 12, 10, (minute += 1))))
    const hidden = () => (registry.form(FORM)?.view.areas.left ?? []).filter((node) => node.invisible).map((node) => node.id)
    return { registry, store, customizations, hidden }
  }

  it('saves the state before the first change, and then one version for each change, the latest first', () => {
    const { customizations, store } = setup()
    expect(customizations.versionsOf(FORM)).toEqual([])
    customizations.add(hide('Ocultar el apellido'))
    customizations.add(hide('Ocultar el segundo nombre', 'secondName'))

    const versions = customizations.versionsOf(FORM)
    expect(versions.map((version) => version.note)).toEqual(['Ocultar el segundo nombre', 'Ocultar el apellido', 'Como la dejaron los módulos'])
    expect(versions[2]?.xml).toBe(`<view id="${FORM}"/>`)
    expect(versions[1]?.xml).toContain('<modify target="surname" invisible="true"/>')
    expect(versions[0]?.xml).toContain('<modify target="secondName" invisible="true"/>')
    expect(versions.map((version) => version.at)).toEqual(['2026-12-12T10:03:00.000Z', '2026-12-12T10:02:00.000Z', '2026-12-12T10:01:00.000Z'])
    expect(store.load().versions).toEqual(versions)
  })

  it('keeps the versions of each view apart', () => {
    const { customizations } = setup()
    customizations.add(hide('Ocultar el apellido'))
    customizations.add({ view: USER_LIST_VIEW.id, name: 'Ocultar el correo', ops: [{ op: 'modify', target: 'email', attrs: { invisible: true } }] })
    expect(customizations.versionsOf(FORM)).toHaveLength(2)
    expect(customizations.versionsOf(USER_LIST_VIEW.id).map((version) => version.note)).toEqual(['Ocultar el correo', 'Como la dejaron los módulos'])
  })

  it('writes in words what happened: turning a change off or on, deleting it, resetting and typing', () => {
    const { customizations } = setup()
    const first = customizations.add(hide('Ocultar el apellido'))
    customizations.setActive(first.id ?? '', false)
    customizations.setActive(first.id ?? '', true)
    customizations.remove(first.id ?? '')
    customizations.add(hide('Otra vez'))
    customizations.reset(FORM)
    customizations.replaceView(FORM, [hide('Desde el texto')])
    customizations.replaceView(FORM, [hide('Con nota')], 'Con una nota propia')
    expect(customizations.versionsOf(FORM).map((version) => version.note)).toEqual([
      'Con una nota propia',
      'Se aplicó el texto de los cambios',
      'Se restableció la vista',
      'Otra vez',
      'Se eliminó «Ocultar el apellido»',
      'Se activó «Ocultar el apellido»',
      'Se desactivó «Ocultar el apellido»',
      'Ocultar el apellido',
      'Como la dejaron los módulos',
    ])
  })

  it('does not save a version when nothing changed', () => {
    const { customizations } = setup()
    customizations.reset(FORM)
    customizations.replaceView(FORM, [])
    customizations.setActive('no-existe', false)
    customizations.remove('no-existe')
    expect(customizations.versionsOf(FORM)).toEqual([])
    customizations.add(hide('Ocultar el apellido'))
    const count = customizations.versionsOf(FORM).length
    customizations.replaceView(FORM, [hide('Ocultar el apellido')])
    expect(customizations.versionsOf(FORM)).toHaveLength(count)
  })

  it('saves the state that already existed, when the application opened with changes but no versions', () => {
    const registry = createViewRegistry([USER_FORM_VIEW])
    const store = createMemoryViewStore({ changes: [{ id: 'a', view: FORM, module: CUSTOM_MODULE, name: 'Viejo', ops: [{ op: 'remove', target: 'surname' }] }] })
    const customizations = createCustomizations(registry, store, () => 'n')
    customizations.add(hide('Nuevo', 'secondName'))
    expect(customizations.versionsOf(FORM).map((version) => version.note)).toEqual(['Nuevo', 'Antes de los cambios guardados'])
  })

  it('goes back to a version, saves that as one more version, and can go back again', () => {
    const { customizations, hidden } = setup()
    customizations.add(hide('Ocultar el apellido'))
    customizations.add(hide('Ocultar el segundo nombre', 'secondName'))
    expect(hidden()).toEqual(['secondName', 'surname'])

    const [, onlySurname, original] = customizations.versionsOf(FORM)
    expect(customizations.restore(onlySurname?.id ?? '')).toEqual({ ok: true })
    expect(hidden()).toEqual(['surname'])
    expect(customizations.versionsOf(FORM)[0]?.note).toBe('Se volvió a la versión «Ocultar el apellido»')
    expect(customizations.of(FORM)).toHaveLength(1)

    expect(customizations.restore(original?.id ?? '')).toEqual({ ok: true })
    expect(hidden()).toEqual([])
    expect(customizations.of(FORM)).toEqual([])
  })

  it('refuses a version that does not exist or whose text no longer fits, and changes nothing', () => {
    const registry = createViewRegistry([USER_FORM_VIEW])
    const broken: ViewVersion = { id: 'v', view: FORM, at: '2026-12-12T10:00:00.000Z', note: 'rota', xml: '<view' }
    const orphan: ViewVersion = { id: 'o', view: 'no.existe', at: broken.at, note: 'huérfana', xml: '<view id="no.existe"/>' }
    const customizations = createCustomizations(registry, createMemoryViewStore({ versions: [broken, orphan] }), () => 'n')
    customizations.add(hide('Ocultar el apellido'))
    const before = customizations.versionsOf(FORM).length

    expect(customizations.restore('nada')).toEqual({ ok: false, errors: ['Esa versión ya no existe.'] })
    expect(customizations.restore('o')).toEqual({ ok: false, errors: ['Esa versión ya no existe.'] })
    const refused = customizations.restore('v')
    expect(!refused.ok && refused.errors[0]).toContain('Línea 1')
    expect(customizations.of(FORM)).toHaveLength(1)
    expect(customizations.versionsOf(FORM)).toHaveLength(before)
  })

  it(`keeps at most ${MAX_VERSIONS} versions of a view, dropping the oldest, and not the ones of other views`, () => {
    const { customizations } = setup()
    customizations.add({ view: USER_LIST_VIEW.id, name: 'Ocultar el correo', ops: [{ op: 'modify', target: 'email', attrs: { invisible: true } }] })
    for (let n = 1; n <= MAX_VERSIONS + 5; n += 1) customizations.add(hide(`Cambio ${n}`, `campo${n}`))
    const versions = customizations.versionsOf(FORM)
    expect(versions).toHaveLength(MAX_VERSIONS)
    expect(versions[0]?.note).toBe(`Cambio ${MAX_VERSIONS + 5}`)
    expect(versions.at(-1)?.note).toBe('Cambio 6')
    expect(customizations.versionsOf(USER_LIST_VIEW.id)).toHaveLength(2)
  })

  it('come back, with their changes, when the application opens again from the same store', () => {
    const { store, customizations } = setup()
    customizations.add(hide('Ocultar el apellido'))
    const again = createCustomizations(createViewRegistry([USER_FORM_VIEW]), store)
    expect(again.versionsOf(FORM).map((version) => version.note)).toEqual(['Ocultar el apellido', 'Como la dejaron los módulos'])
    expect(again.of(FORM)).toHaveLength(1)
  })

  it('are forgotten, with the changes, by clear', () => {
    const { customizations, store } = setup()
    customizations.add(hide('Ocultar el apellido'))
    customizations.clear()
    expect(customizations.versionsOf(FORM)).toEqual([])
    expect(customizations.of(FORM)).toEqual([])
    expect(store.load()).toEqual({ changes: [], versions: [] })
  })
})
