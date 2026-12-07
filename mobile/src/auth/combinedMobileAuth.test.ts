import type { AuthClient } from './authClient'
import { createCombinedMobileAuth } from './combinedMobileAuth'
import { createMemoryTokenStore } from './tokenStore'

const payload = btoa(JSON.stringify({ sub: 'user', roles: ['DOC'], idp: 'propio' }))
const session = { accessToken: `header.${payload}.signature`, tokenType: 'Bearer', expiresAt: '2099-01-01T00:00:00Z', refreshExpiresAt: '2099-01-02T00:00:00Z', refreshToken: 'rotated' }
const oidc = (): AuthClient => ({
  signIn: jest.fn(async () => ({ status: 'cancelled' as const })),
  resume: jest.fn(async () => ({ status: 'none' as const })),
  signOut: jest.fn(async () => {}),
  getAccessToken: jest.fn(async () => 'oidc-token'),
})

afterEach(() => jest.restoreAllMocks())

describe('combined mobile authentication', () => {
  it('resumes local sessions with the local token without calling Keycloak', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(session), { status: 200 }))
    const provider = oidc()
    const store = createMemoryTokenStore('old')
    const auth = createCombinedMobileAuth(provider, 'https://example.test', store)
    expect((await auth.resume()).status).toBe('signed-in')
    expect(await auth.getAccessToken()).toBe(session.accessToken)
    expect(await store.read()).toBe('rotated')
    expect(provider.resume).not.toHaveBeenCalled()
  })

  it('uses Keycloak when there is no local session', async () => {
    const provider = oidc()
    const auth = createCombinedMobileAuth(provider, 'https://example.test', createMemoryTokenStore())
    expect((await auth.resume()).status).toBe('none')
    expect(provider.resume).toHaveBeenCalledTimes(1)
    expect(await auth.getAccessToken()).toBe('oidc-token')
  })

  it('opens Keycloak even when the kept local session cannot be closed', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'))
    const provider = oidc()
    const store = createMemoryTokenStore('old')
    const auth = createCombinedMobileAuth(provider, 'https://example.test', store)
    expect((await auth.signIn()).status).toBe('cancelled')
    expect(provider.signIn).toHaveBeenCalledTimes(1)
    expect(await store.read()).toBeNull()
  })
})
