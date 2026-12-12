import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createWebAuth } from './webAuth'

const claims = btoa(JSON.stringify({ sub: 'user', roles: ['DOC'], idp: 'keycloak' }))
const token = `header.${claims}.signature`
const session = { accessToken: token, tokenType: 'Bearer', expiresAt: '2099-01-01T00:00:00Z', refreshExpiresAt: '2099-01-02T00:00:00Z' }
const answer = (body: object = session) => new Response(JSON.stringify(body), { status: 200 })
const closed = () => new Response(null, { status: 204 })

function setUp(server: (path: string) => Response = (path) => (path.endsWith('/closure') ? closed() : answer())) {
  const fetcher = vi.fn<typeof fetch>(async (input) => server(String(input)))
  vi.stubGlobal('fetch', fetcher)
  const go = vi.fn<(url: string) => void>()
  const auth = createWebAuth('/api', go)
  const listener = { onRenewed: vi.fn(), onExpired: vi.fn(), onSignedOut: vi.fn() }
  auth.client.subscribe(listener)
  return { auth, fetcher, go, listener }
}

/** Starts the sign-in and comes back from it to `/callback` with that query. */
async function backFromProvider(auth: ReturnType<typeof createWebAuth>, query: string) {
  await auth.client.signIn('/perfil', 'method')
  window.history.pushState({}, '', `/callback${query}`)
}

beforeEach(() => {
  vi.stubGlobal('navigator', { ...navigator, locks: { request: async (_: string, callback: () => Promise<unknown>) => callback() } })
})

afterEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  window.history.pushState({}, '', '/')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('web authentication', () => {
  it('opens identity-service with the challenge of a verifier that stays in the browser', async () => {
    const { auth, go } = setUp()
    await auth.client.signIn('//otro.sitio', 'method')

    const url = new URL(go.mock.calls[0]![0], 'http://localhost')
    expect(url.pathname).toBe('/api/v1/redirect-sign-ins')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      methodId: 'method',
      client: 'WEB',
      returnUri: `${window.location.origin}/callback`,
      codeChallenge: expect.stringMatching(/^[A-Za-z0-9_-]{43}$/),
    })
    const pending = JSON.parse(sessionStorage.getItem('mp.redirect-sign-in')!) as { codeVerifier: string; returnTo: string }
    expect(pending.returnTo).toBe('/')
    expect(pending.codeVerifier).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(go.mock.calls[0]![0]).not.toContain(pending.codeVerifier)
  })

  it('opens the provider in the browser of the computer inside the desktop application', async () => {
    const go = vi.fn<(url: string) => void>()
    const openSignIn = vi.fn<(url: string) => Promise<void>>(() => Promise.resolve())
    const auth = createWebAuth('/api', go, { returnUri: 'mentorapredict://callback', openSignIn })

    await auth.client.signIn('/perfil', 'method')

    const url = new URL(openSignIn.mock.calls[0]![0], 'http://localhost')
    expect(url.pathname).toBe('/api/v1/redirect-sign-ins')
    expect(url.searchParams.get('returnUri')).toBe('mentorapredict://callback')
    expect(url.searchParams.get('client')).toBe('WEB')
    expect(go).not.toHaveBeenCalled()
  })

  it('exchanges the code for a session and returns to the page that was asked for', async () => {
    const { auth, fetcher } = setUp()
    await backFromProvider(auth, '?code=one-time')
    const verifier = (JSON.parse(sessionStorage.getItem('mp.redirect-sign-in')!) as { codeVerifier: string }).codeVerifier

    expect(await auth.client.completeSignIn()).toEqual({ session: { claims: expect.objectContaining({ idp: 'keycloak' }) }, returnTo: '/perfil' })
    expect(fetcher).toHaveBeenCalledWith('/api/v1/redirect-sign-ins/sessions', expect.objectContaining({
      credentials: 'include',
      headers: expect.objectContaining({ 'X-Mentora-CSRF': '1' }),
      body: JSON.stringify({ code: 'one-time', codeVerifier: verifier, client: 'WEB' }),
    }))
    expect(await auth.client.getAccessToken()).toBe(token)
    expect(sessionStorage.getItem('mp.redirect-sign-in')).toBeNull()
    expect(localStorage.getItem('mp.local-session-hint')).toBe('1')
    expect(JSON.stringify(localStorage) + JSON.stringify(sessionStorage)).not.toContain(token)
  })

  it('fails without asking for a session when the provider denies the access', async () => {
    const { auth, fetcher } = setUp()
    await backFromProvider(auth, '?error=access_denied')
    await expect(auth.client.completeSignIn()).rejects.toThrow()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('does not accept a code that nobody asked for', async () => {
    const { auth, fetcher } = setUp()
    window.history.pushState({}, '', '/callback?code=planted')
    await expect(auth.client.completeSignIn()).rejects.toThrow()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('fails when the code is rejected', async () => {
    const { auth } = setUp(() => new Response(null, { status: 401 }))
    await backFromProvider(auth, '?code=used')
    await expect(auth.client.completeSignIn()).rejects.toThrow()
    expect(await auth.client.getAccessToken()).toBeNull()
  })

  it('publishes the session of a local account and uses its token for API calls', async () => {
    const { auth, listener } = setUp()
    expect(await auth.password({ methodId: 'local', username: 'user', password: 'secret' })).toBe('signed-in')
    expect(listener.onRenewed).toHaveBeenCalledWith({ claims: expect.objectContaining({ sub: 'user' }) })
    expect(await auth.client.getAccessToken()).toBe(token)
  })

  it('closes the session in identity-service and shows that it is closed', async () => {
    const { auth, fetcher, go, listener } = setUp()
    await auth.password({ methodId: 'local', username: 'user', password: 'secret' })
    await auth.client.signOut()
    expect(fetcher).toHaveBeenLastCalledWith('/api/v1/sessions/closure', expect.anything())
    expect(go).toHaveBeenCalledWith('/sesion-cerrada')
    expect(listener.onExpired).not.toHaveBeenCalled()
    expect(localStorage.getItem('mp.local-session-hint')).toBeNull()
  })

  it('goes back to the sign-in screen to sign in again after the session ends', async () => {
    const { auth, go, listener } = setUp((path) => {
      if (path.endsWith('/renewal')) return new Response(null, { status: 401 })
      if (path.endsWith('/closure')) return closed()
      return answer({ ...session, expiresAt: '2000-01-01T00:00:00Z' })
    })
    await auth.password({ methodId: 'local', username: 'user', password: 'secret' })
    expect(await auth.client.getAccessToken()).toBeNull()
    expect(listener.onExpired).toHaveBeenCalledOnce()

    await auth.client.signIn('/perfil')
    expect(listener.onSignedOut).toHaveBeenCalledOnce()
    expect(go).not.toHaveBeenCalled()
  })

  it.each([
    [200, 'onRenewed'],
    [401, 'onExpired'],
  ] as const)('resumes after a reload: a %i calls %s', async (status, event) => {
    localStorage.setItem('mp.local-session-hint', '1')
    const { auth, listener } = setUp(() => (status === 200 ? answer() : new Response(null, { status })))
    expect(auth.client.canResume()).toBe(true)
    await auth.client.resume()
    expect(listener[event]).toHaveBeenCalledOnce()
  })

  it('reports that the session could not be resumed while the service is down', async () => {
    const { auth } = setUp(() => new Response(null, { status: 503 }))
    await expect(auth.client.resume()).rejects.toThrow()
  })
})
