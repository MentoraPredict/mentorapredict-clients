import { createServices } from './createSession'

const mockToken = jest.fn(async () => 'session-token')

jest.mock('./oidcAuthClient', () => ({ createOidcAuthClient: () => ({ getAccessToken: mockToken }) }))

const config = { apiBaseUrl: 'http://localhost:8081', oidc: { issuer: 'http://localhost:8180/realms/mentora', clientId: 'mentora-mobile' }, demo: false }
const original = globalThis.fetch
const server = jest.fn<Promise<Response>, [RequestInfo | URL, RequestInit?]>(
  async () => ({ ok: true, status: 200, json: async () => ({ methods: [{ id: '1', kind: 'KEYCLOAK', name: 'Keycloak' }], roles: [] }) }) as Response,
)

beforeEach(() => {
  server.mockClear()
  globalThis.fetch = server
})
afterAll(() => {
  globalThis.fetch = original
})

describe('services of the application', () => {
  it('calls the configured API with the token of the session', async () => {
    const { api, demo } = createServices(config)

    await api.send('GET', '/v1/roles')

    expect(demo).toBeNull()
    expect(server.mock.calls[0]![0]).toBe('http://localhost:8081/v1/roles')
    expect(server.mock.calls[0]![1]?.headers).toMatchObject({ Authorization: 'Bearer session-token' })
  })

  it('asks for the methods of the institution without a token', async () => {
    const methods = await createServices(config).loadMethods!()

    expect(methods).toHaveLength(1)
    expect(server.mock.calls[0]![0]).toBe('http://localhost:8081/v1/login-methods')
    expect(server.mock.calls[0]![1]?.headers).not.toHaveProperty('Authorization')
  })

  it.each([{ apiBaseUrl: null }, { oidc: null }])('sends nothing and invents nothing with %o', async (missing) => {
    const { auth, api, loadMethods, demo } = createServices({ ...config, ...missing })

    expect({ auth, loadMethods, demo }).toEqual({ auth: null, loadMethods: null, demo: null })
    expect(await api.send('GET', '/v1/roles')).toMatchObject({ ok: false, failure: 'unauthenticated' })
    expect(server).not.toHaveBeenCalled()
  })

  it('uses invented data only when it is asked for', () => {
    expect(createServices({ ...config, demo: true }).demo).not.toBeNull()
    expect(server).not.toHaveBeenCalled()
  })
})
