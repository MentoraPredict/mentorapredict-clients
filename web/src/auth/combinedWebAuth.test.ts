import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFakeAuthClient } from '@/test/fakeAuthClient'
import { createCombinedWebAuth } from './combinedWebAuth'

const claims = btoa(JSON.stringify({ sub: 'user', roles: ['DOC'], idp: 'propio' }))
const token = `header.${claims}.signature`
const session = { accessToken: token, tokenType: 'Bearer', expiresAt: '2099-01-01T00:00:00Z', refreshExpiresAt: '2099-01-02T00:00:00Z' }

afterEach(() => { localStorage.clear(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('combined web authentication', () => {
  it('publishes a local session and uses its token for API calls', async () => {
    vi.stubGlobal('navigator', { ...navigator, locks: { request: async (_: string, callback: () => Promise<unknown>) => callback() } })
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(session), { status: 200 })))
    const oidc = createFakeAuthClient()
    const auth = createCombinedWebAuth(oidc.client, '/api')
    const listener = { onRenewed: vi.fn(), onExpired: vi.fn() }
    auth.client.subscribe(listener)
    expect(await auth.password({ methodId: 'local', username: 'user', password: 'secret' })).toBe('signed-in')
    expect(listener.onRenewed).toHaveBeenCalledWith({ claims: expect.objectContaining({ idp: 'propio', sub: 'user' }) })
    expect(await auth.client.getAccessToken()).toBe(token)
    expect(oidc.client.getAccessToken).not.toHaveBeenCalled()
  })
  it('reports an intentional local sign-out separately from expiry', async () => {
    vi.stubGlobal('navigator', { ...navigator, locks: { request: async (_: string, callback: () => Promise<unknown>) => callback() } })
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => String(input).endsWith('/closure')
      ? new Response(null, { status: 204 })
      : new Response(JSON.stringify(session), { status: 200 })))
    const auth = createCombinedWebAuth(createFakeAuthClient().client, '/api')
    const listener = { onRenewed: vi.fn(), onExpired: vi.fn(), onSignedOut: vi.fn() }
    auth.client.subscribe(listener)
    await auth.password({ methodId: 'local', username: 'user', password: 'secret' })
    await auth.client.signOut()
    expect(listener.onSignedOut).toHaveBeenCalledOnce()
    expect(listener.onExpired).not.toHaveBeenCalled()
    expect(localStorage.getItem('mp.local-session-hint')).toBeNull()
  })
  it('goes back to the own form, not to Keycloak, to sign in again after a local session ends', async () => {
    vi.stubGlobal('navigator', { ...navigator, locks: { request: async (_: string, callback: () => Promise<unknown>) => callback() } })
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input)
      if (path.endsWith('/renewal')) return new Response(null, { status: 401 })
      if (path.endsWith('/closure')) return new Response(null, { status: 204 })
      return new Response(JSON.stringify({ ...session, expiresAt: '2000-01-01T00:00:00Z' }), { status: 200 })
    }))
    const oidc = createFakeAuthClient()
    const auth = createCombinedWebAuth(oidc.client, '/api')
    const listener = { onRenewed: vi.fn(), onExpired: vi.fn(), onSignedOut: vi.fn() }
    auth.client.subscribe(listener)
    await auth.password({ methodId: 'local', username: 'user', password: 'secret' })
    expect(await auth.client.getAccessToken()).toBeNull()
    expect(listener.onExpired).toHaveBeenCalledOnce()
    await auth.client.signIn('/perfil')
    expect(listener.onSignedOut).toHaveBeenCalledOnce()
    expect(oidc.client.signIn).not.toHaveBeenCalled()
    // From the sign-in screen the button of Keycloak still opens Keycloak.
    await auth.client.signIn('/perfil')
    expect(oidc.client.signIn).toHaveBeenCalledOnce()
  })

})
