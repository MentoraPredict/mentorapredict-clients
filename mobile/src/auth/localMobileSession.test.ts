import { createLocalMobileSession } from './localMobileSession'
import { createMemoryTokenStore } from './tokenStore'

const payload = btoa(JSON.stringify({ sub: 'user', roles: ['DOC'], idp: 'propio' }))
const response = { accessToken: `header.${payload}.signature`, tokenType: 'Bearer', expiresAt: '2099-01-01T00:00:00Z', refreshExpiresAt: '2099-01-02T00:00:00Z', refreshToken: 'new-refresh' }

afterEach(() => jest.restoreAllMocks())

describe('local mobile session', () => {
  it('rotates the secure token before returning the session', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }))
    const store = createMemoryTokenStore('old-refresh')
    const local = createLocalMobileSession('https://example.test', store)
    expect((await local.resume()).status).toBe('signed-in')
    expect(await store.read()).toBe('new-refresh')
    expect(await local.getAccessToken()).toBe(response.accessToken)
  })

  it('removes a rejected refresh token', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 401 }))
    const store = createMemoryTokenStore('old-refresh')
    expect((await createLocalMobileSession('https://example.test', store).resume()).status).toBe('rejected')
    expect(await store.read()).toBeNull()
  })
})
