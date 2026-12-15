import type { Binding, ModelDef, Operation } from './model'
import type { UnaryClient } from './transport'

/**
 * A gRPC server that lives in memory, until the services have a real one. It does what the server of Odoo does
 * with `call_kw`: the call names a model and a method, and the server finds the model, runs the generic
 * operation (`search`, `read`, `create`, `write`, `unlink`) or one of its own methods, and answers or fails with
 * a gRPC status. It is built from the same `ModelDef`s as the screens, so the day that a real server exists the
 * only change is the `UnaryClient` that the application receives.
 */

/** What a gRPC call that does not succeed throws. `code` is the name of the status, as `failureOfGrpc` reads it. */
export class GrpcError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.name = 'GrpcError'
    this.code = code
  }
}

type Row = Record<string, unknown>

export interface SimulatedModel {
  model: ModelDef
  /** The records that the server starts with. */
  records: readonly Row[]
  /** The server side of each named method of the model, as the methods of a Python model in Odoo. */
  methods?: Readonly<Record<string, (record: Row, args: Row) => unknown>>
}

/** One method of the contract: where it is and which model and operation it serves. */
export interface GrpcMethod {
  /** `<service>/<method>` */
  id: string
  service: string
  method: string
  model: string
  /** An operation of the model, or `method` for a named one. */
  kind: Operation | 'method'
  /** `search`, `write`… or the name of the method. */
  operation: string
}

export interface SimulatedGrpc extends UnaryClient {
  /** The methods that the models declare for gRPC. */
  methods(): GrpcMethod[]
  /** Back to the records that the server started with. */
  reset(): void
  /** The identifier of the first record of a model, to prefill a request. */
  sampleId(model: string): string | undefined
  subscribe(listener: () => void): () => void
  version(): number
}

interface Options {
  /** How long each call takes, so that the screens show their "loading" state. */
  latencyMs?: number
}

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

const text = (value: unknown) => (value === undefined || value === null ? '' : String(value))

/** The calls of a model that have a gRPC binding. */
function methodsOf(model: ModelDef): GrpcMethod[] {
  const row = (kind: GrpcMethod['kind'], operation: string, binding: Binding | undefined): GrpcMethod[] =>
    binding?.grpc
      ? [
          {
            id: `${binding.grpc.service}/${binding.grpc.method}`,
            service: binding.grpc.service,
            method: binding.grpc.method,
            model: model.name,
            kind,
            operation,
          },
        ]
      : []
  return [
    ...(Object.entries(model.operations) as [Operation, Binding][]).flatMap(([operation, binding]) => row(operation, operation, binding)),
    ...Object.entries(model.methods ?? {}).flatMap(([name, binding]) => row('method', name, binding)),
  ]
}

/** The methods that the models declare, without a server: for a screen that only lists the contract. */
export const grpcMethodsOf = (models: readonly ModelDef[]): GrpcMethod[] => models.flatMap(methodsOf)

/** A request that the call accepts, to start from: the identifier of a record, the required values… */
export function exampleRequest(method: GrpcMethod, model: ModelDef, sampleId?: string): Row {
  const id = sampleId ?? ''
  const open = Object.entries(model.fields).filter(([, field]) => !field.readonly)
  switch (method.kind) {
    case 'search':
      return {}
    case 'create':
      return Object.fromEntries(open.filter(([, field]) => field.required).map(([name, field]) => [name, field.type === 'boolean' ? true : 'Ejemplo']))
    case 'write': {
      const first = open[0]
      return first ? { id, [first[0]]: first[1].type === 'boolean' ? true : 'Nuevo valor' } : { id }
    }
    default:
      return { id }
  }
}

export function createSimulatedGrpc(models: readonly SimulatedModel[], options: Options = {}): SimulatedGrpc {
  const { latencyMs = 0 } = options
  const byName = new Map(models.map((entry) => [entry.model.name, entry]))
  const catalogue = models.flatMap((entry) => methodsOf(entry.model))
  let data = new Map<string, Row[]>()
  let created = 0
  let version = 0
  const listeners = new Set<() => void>()
  const changed = () => {
    version += 1
    listeners.forEach((listener) => listener())
  }
  const seed = () => {
    data = new Map(models.map((entry) => [entry.model.name, copy(entry.records) as Row[]]))
  }
  seed()

  const rows = (model: string) => data.get(model) ?? []

  function find(entry: SimulatedModel, id: unknown): Row {
    const record = rows(entry.model.name).find((row) => text(row[entry.model.key]) === text(id))
    if (!record) throw new GrpcError('not_found', `No existe ${entry.model.name} con ${entry.model.key} «${text(id)}».`)
    return record
  }

  /** Only what the model declares and does not mark as read only is accepted from a request. */
  const values = (entry: SimulatedModel, request: Row): Row =>
    Object.fromEntries(
      Object.entries(request).filter(([name]) => {
        const field = entry.model.fields[name]
        return field !== undefined && !field.readonly
      }),
    )

  function search(entry: SimulatedModel, request: Row): unknown {
    const { limit, offset, order, ...filter } = request
    for (const name of Object.keys(filter)) {
      if (!entry.model.fields[name]) throw new GrpcError('invalid_argument', `El campo «${name}» no existe en ${entry.model.name}.`)
    }
    let found = rows(entry.model.name).filter((row) => Object.entries(filter).every(([name, value]) => text(row[name]) === text(value)))
    if (typeof order === 'string' && order.trim()) {
      const [field = '', direction] = order.trim().split(/\s+/)
      const sign = direction?.toLowerCase() === 'desc' ? -1 : 1
      found = [...found].sort((a, b) => sign * text(a[field]).localeCompare(text(b[field]), 'es'))
    }
    const from = typeof offset === 'number' ? offset : 0
    const page = copy(found.slice(from, typeof limit === 'number' ? from + limit : undefined))
    return entry.model.collection ? { [entry.model.collection]: page } : page
  }

  function create(entry: SimulatedModel, request: Row): unknown {
    const given = values(entry, request)
    const missing = Object.entries(entry.model.fields).filter(([name, field]) => field.required && !field.readonly && text(given[name]).trim() === '')
    if (missing.length > 0) {
      throw new GrpcError('invalid_argument', `Faltan campos obligatorios: ${missing.map(([, field]) => field.label).join(', ')}.`)
    }
    created += 1
    const record: Row = { ...given, [entry.model.key]: `${entry.model.name}-${created}` }
    rows(entry.model.name).push(record)
    return copy(record)
  }

  function handle(entry: SimulatedModel, method: GrpcMethod, request: Row): unknown {
    switch (method.kind) {
      case 'search':
        return search(entry, request)
      case 'read':
        return copy(find(entry, request.id))
      case 'create':
        return create(entry, request)
      case 'write': {
        const record = find(entry, request.id)
        Object.assign(record, values(entry, request))
        return copy(record)
      }
      case 'unlink': {
        const record = find(entry, request.id)
        data.set(entry.model.name, rows(entry.model.name).filter((row) => row !== record))
        return {}
      }
      default: {
        const run = entry.methods?.[method.operation]
        if (!run) throw new GrpcError('unimplemented', `El servidor no implementa «${method.operation}».`)
        const { id, ...args } = request
        const answer = run(find(entry, id), args)
        return answer === undefined ? {} : copy(answer)
      }
    }
  }

  return {
    methods: () => [...catalogue],
    reset() {
      seed()
      created = 0
      changed()
    },
    sampleId(model) {
      const entry = byName.get(model)
      const first = entry && rows(model)[0]
      return entry && first ? text(first[entry.model.key]) : undefined
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    version: () => version,

    async unary(service, method, request) {
      if (latencyMs > 0) await new Promise((resolve) => setTimeout(resolve, latencyMs))
      const found = catalogue.find((candidate) => candidate.service === service && candidate.method === method)
      const target = found && byName.get(found.model)
      if (!found || !target) throw new GrpcError('unimplemented', `El servidor no tiene el método ${service}/${method}.`)
      try {
        return handle(target, found, request && typeof request === 'object' ? (request as Row) : {})
      } catch (error) {
        throw error instanceof GrpcError ? error : new GrpcError('internal', 'Error inesperado del servidor simulado.')
      }
    },
  }
}
