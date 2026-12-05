import { exchangeCodeAsync, fetchDiscoveryAsync, refreshAsync, revokeAsync, TokenError } from 'expo-auth-session'
import { createOidcAuthClient } from './oidcAuthClient'
import { createMemoryTokenStore } from './tokenStore'

const mockPrompt = jest.fn()
const mockRequests: Record<string, unknown>[] = []
let mockExpoGo = false

jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: () => mockExpoGo }))
jest.mock('expo-constants', () => ({ expoConfig: { hostUri: '127.0.0.1:8082' } }))

jest.mock('expo-auth-session', () => ({
  AuthRequest: class {
    codeVerifier = 'verifier'
    constructor(config: Record<string, unknown>) {
      mockRequests.push(config)
    }
    promptAsync = mockPrompt
  },
  CodeChallengeMethod: { S256: 'S256' },
  Prompt: { Login: 'login' },
  ResponseType: { Code: 'code' },
  TokenTypeHint: { RefreshToken: 'refresh_token' },
  TokenError: class extends Error {
    code: string
    constructor(value: string) {
      super(value)
      this.code = value
    }
  },
  makeRedirectUri: () => 'mentorapredict://callback',
  fetchDiscoveryAsync: jest.fn(),
  exchangeCodeAsync: jest.fn(),
  refreshAsync: jest.fn(),
  revokeAsync: jest.fn(),
}))
jest.mock('expo-web-browser', () => ({ maybeCompleteAuthSession: jest.fn() }))

const discovery = jest.mocked(fetchDiscoveryAsync)
const exchange = jest.mocked(exchangeCodeAsync)
const refresh = jest.mocked(refreshAsync)
const revoke = jest.mocked(revokeAsync)

const DOCUMENT = { authorizationEndpoint: 'https://id.example.test/auth', tokenEndpoint: 'https://id.example.test/token', revocationEndpoint: 'https://id.example.test/revoke' }
const CLAIMS = { sub: 'a', tid: 'b', roles: ['ADM'] }
const jwt = (claims: object) => `header.${btoa(JSON.stringify(claims))}.signature`
const tokens = (refreshToken: string, expiresIn = 300) => ({ accessToken: jwt(CLAIMS), refreshToken, expiresIn }) as never
const rejected = () => new (TokenError as unknown as new (code: string) => Error)('invalid_grant')

function client(kept: string | null = null) {
  const store = createMemoryTokenStore(kept)
  return { store, auth: createOidcAuthClient({ issuer: 'https://id.example.test', clientId: 'mentora-mobile' }, store) }
}

beforeEach(() => {
  jest.resetAllMocks()
  mockExpoGo = false
  mockRequests.length = 0
  discovery.mockResolvedValue(DOCUMENT)
  revoke.mockResolvedValue(true)
  mockPrompt.mockResolvedValue({ type: 'success', params: { code: 'the-code' } })
})

describe('sign-in', () => {
  it('uses a code with PKCE and no secret, and keeps only the refresh token', async () => {
    exchange.mockResolvedValue(tokens('first'))
    const { auth, store } = client()

    expect(await auth.signIn()).toMatchObject({ status: 'signed-in', session: { claims: CLAIMS } })
    expect(mockRequests[0]).toMatchObject({ clientId: 'mentora-mobile', usePKCE: true, codeChallengeMethod: 'S256', responseType: 'code' })
    expect(mockRequests[0]).not.toHaveProperty('clientSecret')
    expect(exchange.mock.calls[0]![0]).toMatchObject({ code: 'the-code', extraParams: { code_verifier: 'verifier' } })
    expect(await store.read()).toBe('first')
    expect(await auth.getAccessToken()).toBe(jwt(CLAIMS))
    expect(refresh).not.toHaveBeenCalled()
  })

  it.each([
    [false, 'mentorapredict://callback'],
    [true, 'exp://127.0.0.1:8082/--/callback'],
  ])('comes back to an address the running application can open (Expo Go: %s)', async (expoGo, address) => {
    mockExpoGo = expoGo
    exchange.mockResolvedValue(tokens('first'))

    await client().auth.signIn()

    expect(mockRequests[0]).toMatchObject({ redirectUri: address })
    expect(exchange.mock.calls[0]![0]).toMatchObject({ redirectUri: address })
  })

  it.each(['cancel', 'dismiss'])('keeps nothing when the window ends with %s', async (type) => {
    mockPrompt.mockResolvedValue({ type })
    const { auth, store } = client()

    expect(await auth.signIn()).toEqual({ status: 'cancelled' })
    expect(await store.read()).toBeNull()
  })

  it('says that the provider rejected the code', async () => {
    exchange.mockRejectedValue(rejected())
    expect(await client().auth.signIn()).toEqual({ status: 'failed' })
  })

  it('says that the provider does not answer, and asks for it again the next time', async () => {
    discovery.mockRejectedValueOnce(new TypeError('Network request failed'))
    exchange.mockResolvedValue(tokens('first'))
    const { auth } = client()

    expect(await auth.signIn()).toEqual({ status: 'unavailable' })
    expect(await auth.signIn()).toMatchObject({ status: 'signed-in' })
  })

  it('does not wait forever for the provider', async () => {
    jest.useFakeTimers()
    discovery.mockReturnValue(new Promise(() => undefined))

    const result = client().auth.signIn()
    await jest.advanceTimersByTimeAsync(15_000)

    expect(await result).toEqual({ status: 'unavailable' })
    jest.useRealTimers()
  })
})

describe('kept session', () => {
  it('has nothing to recover on a new installation', async () => {
    const { auth } = client()

    expect(await auth.resume()).toEqual({ status: 'none' })
    expect(await auth.getAccessToken()).toBeNull()
    expect(discovery).not.toHaveBeenCalled()
  })

  it('is recovered, and the rotated refresh token replaces the old one', async () => {
    refresh.mockResolvedValue(tokens('second'))
    const { auth, store } = client('first')

    expect(await auth.resume()).toMatchObject({ status: 'signed-in' })
    expect(refresh.mock.calls[0]![0]).toMatchObject({ refreshToken: 'first' })
    expect(await store.read()).toBe('second')
  })

  it('renews once for calls made at the same time', async () => {
    refresh.mockResolvedValue(tokens('second'))
    const { auth } = client('first')

    await Promise.all([auth.getAccessToken(), auth.getAccessToken()])

    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('renews a token that is about to expire', async () => {
    exchange.mockResolvedValue(tokens('first', 10))
    refresh.mockResolvedValue(tokens('second'))
    const { auth } = client()
    await auth.signIn()

    await auth.getAccessToken()

    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('ends when the provider no longer accepts the refresh token', async () => {
    refresh.mockRejectedValue(rejected())
    const { auth, store } = client('first')

    expect(await auth.getAccessToken()).toBeNull()
    expect(await store.read()).toBeNull()
  })

  it('stays on the phone while the provider does not answer', async () => {
    refresh.mockRejectedValue(new TypeError('Network request failed'))
    const { auth, store } = client('first')

    expect(await auth.resume()).toEqual({ status: 'unavailable' })
    await expect(auth.getAccessToken()).rejects.toThrow()
    expect(await store.read()).toBe('first')
  })
})

describe('sign-out', () => {
  it('revokes the refresh token and empties the store', async () => {
    const { auth, store } = client('first')

    await auth.signOut()

    expect(revoke.mock.calls[0]![0]).toMatchObject({ token: 'first', clientId: 'mentora-mobile' })
    expect(await store.read()).toBeNull()
  })

  it('forgets the session even when the provider does not answer', async () => {
    revoke.mockRejectedValue(new TypeError('Network request failed'))
    const { auth, store } = client('first')

    await auth.signOut()

    expect(await store.read()).toBeNull()
    expect(await auth.getAccessToken()).toBeNull()
  })
})
