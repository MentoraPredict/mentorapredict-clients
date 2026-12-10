import { isRunningInExpoGo } from 'expo'
import * as WebBrowser from 'expo-web-browser'
import { createMobileAuth, returnAddress } from './mobileAuth'
import { createMemoryTokenStore } from './tokenStore'

jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: jest.fn(() => false) }))
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { hostUri: '192.0.2.10:8082' } } }))
jest.mock('expo-web-browser', () => ({ maybeCompleteAuthSession: jest.fn(), openAuthSessionAsync: jest.fn() }))
jest.mock('expo-crypto', () => ({
  getRandomBytes: (length: number) => new Uint8Array(length).fill(7),
  digestStringAsync: jest.fn(async () => 'ab+/cd=='),
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  CryptoEncoding: { BASE64: 'base64' },
}))

const payload = btoa(JSON.stringify({ sub: 'user', roles: ['DOC'], idp: 'keycloak' }))
const session = { accessToken: `header.${payload}.signature`, tokenType: 'Bearer', expiresAt: '2099-01-01T00:00:00Z', refreshExpiresAt: '2099-01-02T00:00:00Z', refreshToken: 'rotated' }
const answer = (body: object = session) => new Response(JSON.stringify(body), { status: 200 })
const browser = jest.mocked(WebBrowser.openAuthSessionAsync)
const comeBack = (query: string) => browser.mockResolvedValue({ type: 'success', url: `mentorapredict://callback${query}` })

function setUp(kept: string | null = null) {
  const store = createMemoryTokenStore(kept)
  return { store, auth: createMobileAuth('https://example.test', store) }
}

const server = (response: () => Response) => jest.spyOn(globalThis, 'fetch').mockImplementation(async () => response())

beforeEach(() => browser.mockReset())
afterEach(() => jest.restoreAllMocks())

describe('sign-in with Keycloak', () => {
  it('opens identity-service, exchanges the code and keeps the refresh token', async () => {
    const fetcher = server(() => answer())
    comeBack('?code=one-time')
    const { auth, store } = setUp()

    expect(await auth.signIn({ methodId: 'method' })).toMatchObject({ status: 'signed-in', session: { claims: { idp: 'keycloak' } } })

    expect(browser).toHaveBeenCalledWith(
      'https://example.test/v1/redirect-sign-ins?methodId=method&client=MOBILE&returnUri=mentorapredict%3A%2F%2Fcallback&codeChallenge=ab-_cd',
      'mentorapredict://callback',
    )
    expect(fetcher.mock.calls[0]![0]).toBe('https://example.test/v1/redirect-sign-ins/sessions')
    expect(JSON.parse(String(fetcher.mock.calls[0]![1]?.body))).toEqual({ code: 'one-time', codeVerifier: expect.stringMatching(/^[A-Za-z0-9_-]{43}$/), client: 'MOBILE' })
    expect(await store.read()).toBe('rotated')
    expect(await auth.getAccessToken()).toBe(session.accessToken)
  })

  it('says nothing when the person closes the browser', async () => {
    browser.mockResolvedValue({ type: 'cancel' } as Awaited<ReturnType<typeof WebBrowser.openAuthSessionAsync>>)
    expect(await setUp().auth.signIn({ methodId: 'method' })).toEqual({ status: 'cancelled' })
  })

  it('fails without asking for a session when the access is denied', async () => {
    const fetcher = server(() => answer())
    comeBack('?error=access_denied')
    expect(await setUp().auth.signIn({ methodId: 'method' })).toEqual({ status: 'failed' })
    expect(fetcher).not.toHaveBeenCalled()
  })

  it.each([[401, 'failed'], [503, 'unavailable']] as const)('answers a %i of the exchange with %s', async (status, expected) => {
    server(() => new Response(null, { status }))
    comeBack('?code=used')
    expect(await setUp().auth.signIn({ methodId: 'method' })).toEqual({ status: expected })
  })

  it('is unavailable when the browser cannot open', async () => {
    browser.mockRejectedValue(new Error('no browser'))
    expect(await setUp().auth.signIn({ methodId: 'method' })).toEqual({ status: 'unavailable' })
  })

  it('opens nothing without a method', async () => {
    expect(await setUp().auth.signIn()).toEqual({ status: 'failed' })
    expect(browser).not.toHaveBeenCalled()
  })

  it('returns to the development server in Expo Go', () => {
    jest.mocked(isRunningInExpoGo).mockReturnValue(true)
    expect(returnAddress()).toBe('exp://192.0.2.10:8082/--/callback')
    jest.mocked(isRunningInExpoGo).mockReturnValue(false)
  })
})

describe('kept session', () => {
  it('has nothing to recover on a new installation', async () => {
    const fetcher = server(() => answer())
    const { auth } = setUp()
    expect(await auth.resume()).toEqual({ status: 'none' })
    expect(await auth.getAccessToken()).toBeNull()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('is recovered with the refresh token, which is rotated', async () => {
    server(() => answer())
    const { auth, store } = setUp('old')
    expect((await auth.resume()).status).toBe('signed-in')
    expect(await auth.getAccessToken()).toBe(session.accessToken)
    expect(await store.read()).toBe('rotated')
  })

  it.each([[401, 'none', null], [503, 'unavailable', 'old']] as const)('answers a %i of the renewal with %s', async (status, expected, kept) => {
    server(() => new Response(null, { status }))
    const { auth, store } = setUp('old')
    expect(await auth.resume()).toEqual({ status: expected })
    expect(await store.read()).toBe(kept)
  })

  it('says that the session expired when the renewal is rejected', async () => {
    const expiring = { ...session, expiresAt: '2000-01-01T00:00:00Z' }
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(answer(expiring)).mockResolvedValue(new Response(null, { status: 401 }))
    const { auth } = setUp()
    const expired = jest.fn()
    auth.onExpired!(expired)
    await auth.passwordSignIn!({ methodId: 'local', username: 'user', password: 'secret' })
    expect(await auth.getAccessToken()).toBeNull()
    expect(expired).toHaveBeenCalledTimes(1)
  })

  it('closes the session in identity-service and empties the store', async () => {
    const fetcher = server(() => new Response(null, { status: 204 }))
    const { auth, store } = setUp('refresh')
    await auth.signOut()
    expect(fetcher.mock.calls[0]![0]).toBe('https://example.test/v1/sessions/closure')
    expect(await store.read()).toBeNull()
  })
})
