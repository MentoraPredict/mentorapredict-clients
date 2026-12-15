import { checkJava } from './javaCheck'
import type { ModelDef } from './model'
import { exampleRequest, grpcMethodsOf, type GrpcMethod } from './simulated'

/**
 * The server actions of the application, as "Server Actions" of the technical menu of Odoo: a named piece of code
 * that runs on the server and, in ours, calls functions of other services. The code is **Java**, the language of
 * the services. The ones that the system uses are not written by anyone: they come from the models (one for each
 * operation or method that a model sends over gRPC, with the Java that makes the call), so the list is never out of
 * date. The ones that a person adds are kept in a store, like the customizations of the views, and can be copied,
 * changed and deleted.
 *
 * The code is only kept: nothing runs it yet, because the service that would run it (with the `services` object that
 * the examples use) does not exist. The shape of that code is a proposal.
 */

export interface ServerAction {
  id: string
  name: string
  /** The model that the action works on, such as `identity.user`. Empty when it works on none in particular. */
  model: string
  /** The Java that the server runs when the action is used. */
  code: string
  /** The permission that a person needs to run it. Empty: any person that can open the page. */
  permission: string
  help: string
  active: boolean
  /** `system` actions come from the models and are only read; `custom` ones are the person's. */
  source: 'system' | 'custom'
}

/** What a person fills in to make or change an action. */
export type ActionDraft = Omit<ServerAction, 'id' | 'source'>

export type ActionProblems = Partial<Record<'name' | 'code', string>>

/** The code that a new action starts with: it says what is available and how to call another service. */
export const CODE_TEMPLATE = `// Se ejecuta en el servidor cuando se usa la acción.
// \`record\` es el registro sobre el que se actúa; \`services\` llama a otros servicios.
var response = services.grpc("paquete.v1.MiServicio", "MiMetodo", Map.of("id", record.get("id")));
return response;
`

export const EMPTY_DRAFT: ActionDraft = { name: '', model: '', code: CODE_TEMPLATE, permission: '', help: '', active: true }

/** What is wrong with a draft, field by field, in words for the person. Empty when it can be saved. */
export function problemsOf(draft: ActionDraft): ActionProblems {
  const problems: ActionProblems = {}
  if (!draft.name.trim()) problems.name = 'Escriba el nombre de la acción.'
  const errors = checkJava(draft.code)
  if (errors.length > 0) problems.code = errors.join('\n')
  return problems
}

const VERBS: Readonly<Record<string, string>> = {
  search: 'Listar',
  read: 'Leer',
  create: 'Crear',
  write: 'Actualizar',
  unlink: 'Eliminar',
}

const HELPS: Readonly<Record<string, string>> = {
  search: 'Pide la lista de registros del modelo. La solicitud puede llevar filtros.',
  read: 'Pide un registro del modelo por su identificador.',
  create: 'Crea un registro con los valores de la solicitud.',
  write: 'Cambia los valores de un registro. La solicitud lleva su identificador y lo que cambia.',
  unlink: 'Elimina un registro por su identificador.',
}

const nameOf = (method: GrpcMethod) =>
  method.kind === 'method' ? `Método ${method.operation} de ${method.model}` : `${VERBS[method.operation] ?? method.operation} ${method.model}`

/** A value of a request as Java writes it. */
const javaValue = (value: unknown) => (typeof value === 'string' ? JSON.stringify(value) : String(value))

/** The Java of a system action: it builds the example request and calls the method over gRPC. */
function javaOf(method: GrpcMethod, request: Record<string, unknown>): string {
  const entries = Object.entries(request).map(([key, value]) => `${JSON.stringify(key)}, ${javaValue(value)}`)
  return [
    `// Acción del sistema: llama a ${method.service}/${method.method}.`,
    `var request = Map.<String, Object>of(${entries.join(', ')});`,
    `return services.grpc("${method.service}", "${method.method}", request);`,
    '',
  ].join('\n')
}

/** The actions that the models give: one for each operation or method that goes over gRPC. They only change when a model does. */
export function systemActions(models: readonly ModelDef[]): ServerAction[] {
  const byName = new Map(models.map((model) => [model.name, model]))
  return grpcMethodsOf(models).map((method) => {
    const model = byName.get(method.model)
    const what = method.kind === 'method' ? `Acción propia del modelo: ${method.operation}.` : (HELPS[method.operation] ?? '')
    return {
      id: `system.${method.id}`,
      name: nameOf(method),
      model: method.model,
      code: javaOf(method, model ? exampleRequest(method, model) : {}),
      permission: '',
      help: `Llama a ${method.service}/${method.method}. ${what}`.trim(),
      active: true,
      source: 'system',
    }
  })
}

/** Where the actions that a person adds are kept: the browser today, the server when it has a place for them. */
export interface ActionStore {
  load(): ServerAction[]
  save(actions: readonly ServerAction[]): void
}

export function createMemoryActionStore(initial: readonly ServerAction[] = []): ActionStore {
  let kept = [...initial]
  return { load: () => [...kept], save: (actions) => void (kept = [...actions]) }
}

const isAction = (value: unknown): value is ServerAction => {
  if (typeof value !== 'object' || value === null) return false
  const row = value as Record<string, unknown>
  return ['id', 'name', 'model', 'code', 'permission', 'help'].every((key) => typeof row[key] === 'string') && typeof row.active === 'boolean'
}

/** Keeps the actions as JSON in a place like `localStorage`. What cannot be read is left out, so a damaged value never breaks the application. */
export function createStorageActionStore(storage: Pick<Storage, 'getItem' | 'setItem'> | undefined, key = 'mentorapredict.actions.custom'): ActionStore {
  if (!storage) return createMemoryActionStore()
  return {
    load() {
      try {
        const data: unknown = JSON.parse(storage.getItem(key) ?? '[]')
        return Array.isArray(data) ? data.filter(isAction).map((action) => ({ ...action, source: 'custom' as const })) : []
      } catch {
        return []
      }
    },
    save(actions) {
      try {
        storage.setItem(key, JSON.stringify(actions))
      } catch {
        // A full or blocked storage only means that the actions last until the page closes.
      }
    },
  }
}

let counter = 0
const defaultId = () => `a${Date.now().toString(36)}${(counter += 1).toString(36)}`

export type SaveResult = { ok: true; action: ServerAction } | { ok: false; problems: ActionProblems }

/**
 * The actions of the application: the ones of the system, read from the models each time, and the ones of the
 * person, kept in the store. `models` is a function so that a model that a module registers later is seen.
 */
export function createServerActions(models: () => readonly ModelDef[], store: ActionStore, newId: () => string = defaultId) {
  let custom: ServerAction[] = store.load().map((action) => ({ ...action, source: 'custom' as const }))
  let changes = 0
  const listeners = new Set<() => void>()
  const commit = (next: ServerAction[]) => {
    custom = next
    store.save(custom)
    changes += 1
    listeners.forEach((listener) => listener())
  }
  const clean = (draft: ActionDraft): ActionDraft => ({
    ...draft,
    name: draft.name.trim(),
    model: draft.model.trim(),
    permission: draft.permission.trim(),
    help: draft.help.trim(),
  })

  const list = (): ServerAction[] => [...systemActions(models()), ...custom]
  const get = (id: string): ServerAction | undefined => list().find((action) => action.id === id)

  return {
    list,
    get,
    /** Adds an action of the person, or says what is wrong with it. */
    create(draft: ActionDraft): SaveResult {
      const problems = problemsOf(draft)
      if (Object.keys(problems).length > 0) return { ok: false, problems }
      const action: ServerAction = { ...clean(draft), id: newId(), source: 'custom' }
      commit([...custom, action])
      return { ok: true, action }
    },
    /** Changes an action of the person. The ones of the system are not changed: they are copied first. */
    update(id: string, draft: ActionDraft): SaveResult {
      const found = custom.find((action) => action.id === id)
      if (!found) return { ok: false, problems: { name: 'Esta acción es del sistema y no se puede cambiar. Duplíquela para hacer una propia.' } }
      const problems = problemsOf(draft)
      if (Object.keys(problems).length > 0) return { ok: false, problems }
      const action: ServerAction = { ...clean(draft), id, source: 'custom' }
      commit(custom.map((candidate) => (candidate.id === id ? action : candidate)))
      return { ok: true, action }
    },
    /** Deletes an action of the person. It says if there was none to delete (the ones of the system are not). */
    remove(id: string): boolean {
      if (!custom.some((action) => action.id === id)) return false
      commit(custom.filter((action) => action.id !== id))
      return true
    },
    /** A copy of any action, as an action of the person. */
    duplicate(id: string): ServerAction | undefined {
      const found = get(id)
      if (!found) return undefined
      const copy: ServerAction = { ...found, name: `${found.name} (copia)`, id: newId(), source: 'custom' }
      commit([...custom, copy])
      return copy
    },
    /** Deletes every action of the person. */
    clear() {
      commit([])
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    version: () => changes,
  }
}

export type ServerActions = ReturnType<typeof createServerActions>
