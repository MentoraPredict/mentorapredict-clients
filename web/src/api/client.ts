/** Why a call did not succeed. The screens decide what to say for each one. */
export type Failure =
  | 'invalid'
  | 'unauthenticated'
  | 'forbidden'
  | 'not-found'
  | 'conflict'
  | 'unprocessable'
  /** The service or the network is down: the same request can be repeated. */
  | 'unavailable'
  | 'unexpected'

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; failure: Failure; body: unknown }

export interface ApiClient {
  send<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<ApiResult<T>>
}

const FAILURES: Record<number, Failure> = {
  400: 'invalid',
  401: 'unauthenticated',
  403: 'forbidden',
  404: 'not-found',
  409: 'conflict',
  422: 'unprocessable',
  502: 'unavailable',
  503: 'unavailable',
  504: 'unavailable',
}

const TIMEOUT_MS = 15_000

export function createApiClient(
  baseUrl: string,
  getAccessToken: () => Promise<string | null>,
  fetcher: typeof fetch = (input, init) => fetch(input, init),
): ApiClient {
  return {
    async send<T>(method: string, path: string, body?: unknown): Promise<ApiResult<T>> {
      const token = await getAccessToken()
      // Without a token the call cannot succeed, and it is not sent without authentication.
      if (!token) return { ok: false, failure: 'unauthenticated', body: null }

      let response: Response
      try {
        response = await fetcher(`${baseUrl}${path}`, {
          method,
          headers: {
            Accept: 'application/json, application/problem+json',
            Authorization: `Bearer ${token}`,
            ...(body !== undefined && { 'Content-Type': 'application/json' }),
          },
          ...(body !== undefined && { body: JSON.stringify(body) }),
          // The token travels in the header only, never with cookies.
          credentials: 'omit',
          signal: AbortSignal.timeout(TIMEOUT_MS),
        })
      } catch {
        return { ok: false, failure: 'unavailable', body: null }
      }

      const data: unknown = await response.json().catch(() => null)
      if (!response.ok) return { ok: false, failure: FAILURES[response.status] ?? 'unexpected', body: data }
      // A success without the expected JSON is not a success: for example, a proxy that answers HTML.
      if (data === null) return { ok: false, failure: 'unexpected', body: null }
      return { ok: true, status: response.status, data: data as T }
    },
  }
}
