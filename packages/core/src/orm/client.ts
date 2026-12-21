import type { ApiResult } from '../api'
import type { Binding, ModelDef } from './model'
import type { Transport } from './transport'

export type Values = Readonly<Record<string, unknown>>
/** What `search` filters by. Which filters a service understands is the business of the service. */
export type Filter = Readonly<Record<string, string | number | boolean>>

export interface ModelClient<R> {
  search(filter?: Filter): Promise<ApiResult<R[]>>
  read(id: string): Promise<ApiResult<R>>
  create(values: Values): Promise<ApiResult<R>>
  write(id: string, values: Values): Promise<ApiResult<R>>
  unlink(id: string): Promise<ApiResult<void>>
  /** An action of the model that is not CRUD, such as `revokeSessions`. */
  call<T = unknown>(method: string, id: string, args?: Values): Promise<ApiResult<T>>
}

/** The values that a model lets a screen send: the ones it declares and does not mark as read only. */
export function writable(model: ModelDef, values: Values): Values {
  return Object.fromEntries(
    Object.entries(values).filter(([name]) => {
      const field = model.fields[name]
      return field !== undefined && !field.readonly
    }),
  )
}

function unwrap<R>(model: ModelDef, data: unknown): R[] {
  if (Array.isArray(data)) return data as R[]
  const list = model.collection && data && typeof data === 'object' ? (data as Record<string, unknown>)[model.collection] : undefined
  return Array.isArray(list) ? (list as R[]) : []
}

/** The operations of a model over a transport. The screens use this and never a path or a service name. */
export function createModelClient<R = Record<string, unknown>>(model: ModelDef, transport: Transport): ModelClient<R> {
  const run = <T>(operation: string, binding: Binding | undefined, id?: string, payload?: unknown): Promise<ApiResult<T>> =>
    binding
      ? transport<T>({ model: model.name, operation, binding, id, payload })
      : Promise.resolve({ ok: false, failure: 'unexpected', body: { detail: `${model.name}.${operation} is not declared` } })

  return {
    async search(filter) {
      const answer = await run<unknown>('search', model.operations.search, undefined, filter)
      return answer.ok ? { ...answer, data: unwrap<R>(model, answer.data) } : answer
    },
    read: (id) => run<R>('read', model.operations.read, id),
    create: (values) => run<R>('create', model.operations.create, undefined, writable(model, values)),
    write: (id, values) => run<R>('write', model.operations.write, id, writable(model, values)),
    unlink: (id) => run<void>('unlink', model.operations.unlink, id),
    call: <T = unknown>(method: string, id: string, args?: Values) => run<T>(method, model.methods?.[method], id, args),
  }
}
