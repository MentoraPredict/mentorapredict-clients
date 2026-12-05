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
})
