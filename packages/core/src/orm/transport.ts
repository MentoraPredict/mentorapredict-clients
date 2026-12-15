import type { ApiClient, ApiResult, Failure } from '../api'
import type { Binding } from './model'

/** One call of a model, before it chooses a protocol. */
export interface Call {
  model: string
  operation: string
  binding: Binding
  /** The identifier of the record, for the calls on one record. */
  id?: string | undefined
  /** The values (create, write), the filter (search) or the arguments (a method). */
  payload?: unknown
}

/** Takes a call to the server. There is one per protocol, and screens never see which one is in use. */
export type Transport = <T>(call: Call) => Promise<ApiResult<T>>

const fail = (failure: Failure, detail: string): ApiResult<never> => ({ ok: false, failure, body: { detail } })

const withId = (path: string, id: string | undefined) => path.replace('{id}', encodeURIComponent(id ?? ''))

function withQuery(path: string, payload: unknown) {
  if (!payload || typeof payload !== 'object') return path
  const pairs = Object.entries(payload).flatMap(([key, value]) => (value === undefined || value === null ? [] : [[key, String(value)] as [string, string]]))
  return pairs.length > 0 ? `${path}?${new URLSearchParams(pairs).toString()}` : path
}

/** REST: the binding names the method and the path. A filter travels in the address and the values in the body. */
export function restTransport(api: ApiClient): Transport {
  return async <T>(call: Call) => {
    const rest = call.binding.rest
    if (!rest) return fail('unexpected', `${call.model}.${call.operation} has no REST route`)
    const path = withId(rest.path, call.id)
    if (rest.method === 'GET' || rest.method === 'DELETE') return api.send<T>(rest.method, withQuery(path, call.payload))
    return api.send<T>(rest.method, path, call.payload ?? {})
  }
}

/**
 * What a gRPC client has to offer: one unary call. Connect-Web, gRPC-Web or a native client are wrapped in
 * five lines to fit, so that the application does not depend on any of them. It throws an error with `code`
 * (the number of the gRPC status or its name) when the call does not succeed.
 */
export interface UnaryClient {
  unary(service: string, method: string, request: unknown): Promise<unknown>
}

const BY_NAME: Readonly<Record<string, Failure>> = {
  invalid_argument: 'invalid',
  out_of_range: 'invalid',
  unauthenticated: 'unauthenticated',
  permission_denied: 'forbidden',
  not_found: 'not-found',
  already_exists: 'conflict',
  aborted: 'conflict',
  failed_precondition: 'unprocessable',
  unavailable: 'unavailable',
  deadline_exceeded: 'unavailable',
}

const BY_NUMBER: Readonly<Record<number, string>> = {
  3: 'invalid_argument',
  11: 'out_of_range',
  16: 'unauthenticated',
  7: 'permission_denied',
  5: 'not_found',
  6: 'already_exists',
  10: 'aborted',
  9: 'failed_precondition',
  14: 'unavailable',
  4: 'deadline_exceeded',
}

/** The failure that a gRPC status stands for, as the screens already know it from REST. */
export function failureOfGrpc(code: unknown): Failure {
  const name = typeof code === 'number' ? BY_NUMBER[code] : typeof code === 'string' ? code.toLowerCase() : undefined
  return (name && BY_NAME[name]) || 'unexpected'
}

export function grpcTransport(client: UnaryClient): Transport {
  return async <T>(call: Call) => {
    const grpc = call.binding.grpc
    if (!grpc) return fail('unexpected', `${call.model}.${call.operation} has no gRPC method`)
    const values = call.payload && typeof call.payload === 'object' ? call.payload : {}
    const request = call.id === undefined ? values : { id: call.id, ...values }
    try {
      return { ok: true, status: 200, data: (await client.unary(grpc.service, grpc.method, request)) as T }
    } catch (error) {
      const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined
      return { ok: false, failure: failureOfGrpc(code), body: null }
    }
  }
}

/**
 * The step from REST to gRPC, one operation at a time: a call goes by gRPC when its binding declares a gRPC
 * method and there is a client for it, and by REST otherwise.
 */
export function routeTransport(rest: Transport, grpc?: Transport): Transport {
  return <T>(call: Call) => (grpc && call.binding.grpc ? grpc<T>(call) : rest<T>(call))
}
