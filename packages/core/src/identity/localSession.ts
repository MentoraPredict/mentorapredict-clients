import type { components } from './contract'

export type SignInRequest = components['schemas']['SignInRequest']
export type SessionResponse = components['schemas']['SessionResponse']
export type PasswordChangeRequest = components['schemas']['PasswordChangeRequest']
export type CreateLocalAccountRequest = components['schemas']['CreateLocalAccountRequest']
export type LocalAccountResponse = components['schemas']['LocalAccountResponse']
export type RedirectSessionRequest = components['schemas']['RedirectSessionRequest']

export type LocalSessionResult =
  | { status: 'success'; session: SessionResponse }
  | { status: 'invalid' | 'rejected' | 'temporary-password' | 'invalid-password' | 'rate-limited' | 'unavailable' | 'unexpected' }

type FailedStatus = Exclude<LocalSessionResult, { status: 'success' }>['status']

const FAILED: Partial<Record<number, FailedStatus>> = {
  400: 'invalid',
  401: 'rejected',
  403: 'temporary-password',
  422: 'invalid-password',
  429: 'rate-limited',
  503: 'unavailable',
}

/** A session with everything this client needs: the phone keeps the token that renews it. */
function isSession(value: unknown, client: 'WEB' | 'MOBILE'): value is SessionResponse {
  if (typeof value !== 'object' || value === null) return false
  const data = value as Partial<SessionResponse>
  const required: unknown[] = [data.accessToken, data.tokenType, data.expiresAt, data.refreshExpiresAt]
  if (client === 'MOBILE') required.push(data.refreshToken)
  return required.every((field) => typeof field === 'string')
}

/** Public identity routes never send the access token. Web uses the server's HttpOnly cookie. */
export function createLocalSessionApi(baseUrl: string, client: 'WEB' | 'MOBILE', fetcher: typeof fetch = fetch) {
  async function post(path: string, body?: unknown): Promise<Response> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15_000)
    try {
      return await fetcher(`${baseUrl}${path}`, {
        method: 'POST',
        credentials: client === 'WEB' ? 'include' : 'omit',
        headers: {
          Accept: 'application/json',
          ...(client === 'WEB' && { 'X-Mentora-CSRF': '1' }),
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
        },
        ...(body !== undefined && { body: JSON.stringify(body) }),
        signal: controller.signal,
      })
    } finally {
      clearTimeout(timer)
    }
  }

  async function readSession(response: Response): Promise<LocalSessionResult> {
    if (response.status !== 200) return { status: FAILED[response.status] ?? 'unexpected' }
    const session: unknown = await response.json().catch(() => null)
    return isSession(session, client) ? { status: 'success', session } : { status: 'unexpected' }
  }

  return {
    async signIn(request: Omit<SignInRequest, 'client'>): Promise<LocalSessionResult> {
      try { return await readSession(await post('/v1/sessions', { ...request, client })) }
      catch { return { status: 'unavailable' } }
    },
    /** Exchanges the code a provider sent back. It works once and for one minute. */
    async redeem(request: Omit<RedirectSessionRequest, 'client'>): Promise<LocalSessionResult> {
      try { return await readSession(await post('/v1/redirect-sign-ins/sessions', { ...request, client })) }
      catch { return { status: 'unavailable' } }
    },
    async renew(refreshToken?: string): Promise<LocalSessionResult> {
      try { return await readSession(await post('/v1/sessions/renewal', client === 'MOBILE' ? { refreshToken } : undefined)) }
      catch { return { status: 'unavailable' } }
    },
    async close(refreshToken?: string): Promise<'closed' | 'invalid' | 'unavailable' | 'unexpected'> {
      try {
        const response = await post('/v1/sessions/closure', client === 'MOBILE' ? { refreshToken } : undefined)
        if (response.status === 204) return 'closed'
        if (response.status === 400) return 'invalid'
        if (response.status === 503) return 'unavailable'
        return 'unexpected'
      } catch { return 'unavailable' }
    },
  }
}

export interface LocalTokenStore {
  read(): Promise<string | null>
  write(token: string): Promise<void>
  clear(): Promise<void>
}

export type LocalSessionApi = ReturnType<typeof createLocalSessionApi>

/** Holds access tokens in memory and serializes rotation; no background renewal is scheduled. */
export function createLocalSession(
  api: LocalSessionApi,
  client: 'WEB' | 'MOBILE',
  store: LocalTokenStore | null,
  exclusive: <T>(operation: () => Promise<T>) => Promise<T> = (operation) => operation(),
) {
  let access: { token: string; expiresAt: number } | null = null
  let pending: Promise<LocalSessionResult> | null = null
  let generation = 0
  /** The token in memory cannot be renewed: when it expires, the session is over. */
  let temporary = false

  async function keep(session: SessionResponse, started: number): Promise<boolean> {
    if (started !== generation) return false
    if (client === 'MOBILE') {
      if (!store || !session.refreshToken) throw new Error('Missing refresh token')
      await store.write(session.refreshToken)
      if (started !== generation) {
        await store.clear()
        return false
      }
    }
    const expiresAt = Date.parse(session.expiresAt)
    if (!Number.isFinite(expiresAt)) throw new Error('Invalid expiry')
    access = { token: session.accessToken, expiresAt }
    temporary = false
    return true
  }

  async function exchange(): Promise<LocalSessionResult> {
    const started = generation
    return exclusive(async () => {
      if (started !== generation) return { status: 'rejected' }
      const token = client === 'MOBILE' ? await store?.read() : undefined
      if (client === 'MOBILE' && !token) return { status: 'rejected' }
      const result = await api.renew(token ?? undefined)
      if (started !== generation) return { status: 'rejected' }
      if (result.status === 'success') {
        try {
          if (!(await keep(result.session, started))) return { status: 'rejected' }
        } catch {
          access = null
          await store?.clear()
          return { status: 'unavailable' }
        }
      } else if (result.status === 'rejected') {
        access = null
        await store?.clear()
      }
      return result
    })
  }

  function renew() {
    pending ??= exchange().finally(() => { pending = null })
    return pending
  }

  /** A sign-in replaces whatever session there was, however the person proved who they are. */
  function open(request: () => Promise<LocalSessionResult>): Promise<LocalSessionResult> {
    const started = ++generation
    return exclusive(async () => {
      if (started !== generation) return { status: 'rejected' }
      const result = await request()
      if (started !== generation) return { status: 'rejected' }
      if (result.status === 'success') {
        try {
          if (!(await keep(result.session, started))) return { status: 'rejected' }
        } catch {
          access = null
          await store?.clear()
          return { status: 'unavailable' }
        }
      }
      return result
    })
  }

  return {
    signIn: (request: Omit<SignInRequest, 'client'>) => open(() => api.signIn(request)),
    signInWithCode: (request: Omit<RedirectSessionRequest, 'client'>) => open(() => api.redeem(request)),
    resume: renew,
    /** A token that comes with no way to renew it, such as the one of the emergency access. */
    adopt(token: string, expiresAt: number) {
      generation += 1
      temporary = true
      access = { token, expiresAt }
    },
    async getAccessToken(): Promise<string | null> {
      // Renewing would open whatever other session the browser or the phone still keeps.
      if (temporary) return access && access.expiresAt > Date.now() ? access.token : null
      if (access && access.expiresAt - Date.now() > 30_000) return access.token
      const result = await renew()
      if (result.status === 'success') return access?.token ?? null
      if (result.status === 'rejected') return null
      throw new Error('Session renewal unavailable')
    },
    async signOut() {
      generation += 1
      access = null
      // identity-service keeps nothing to close for a temporary token.
      if (temporary) {
        temporary = false
        return
      }
      await exclusive(async () => {
        const token = client === 'MOBILE' ? await store?.read() : undefined
        await store?.clear()
        if (client === 'WEB' || token) {
          const result = await api.close(token ?? undefined)
          if (result !== 'closed') throw new Error('Session closure unavailable')
        }
      })
    },
  }
}
