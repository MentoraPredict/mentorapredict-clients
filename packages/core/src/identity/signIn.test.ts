import { describe, expect, it, vi } from 'vitest'
import { fetchLoginMethods, planSignIn, type LoginMethod } from './signIn'

const keycloak: LoginMethod = { id: '1', kind: 'KEYCLOAK', name: 'Cuentas propias' }
const google: LoginMethod = { id: '2', kind: 'OIDC', name: 'Google' }
const local: LoginMethod = { id: '3', kind: 'LOCAL', name: 'Cuenta local' }
const directory: LoginMethod = { id: '4', kind: 'ACTIVE_DIRECTORY', name: 'Active Directory' }

const answer = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(() => Promise.resolve(new Response(JSON.stringify(body), { status })))

describe('planSignIn', () => {
  it('types the password only for local accounts and Active Directory, and keeps the order', () => {
    expect(planSignIn([google, local, keycloak, directory])).toEqual({
      redirects: [google, keycloak],
      passwords: [local, directory],
      passwordFirst: false,
    })
  })

  it('puts the form first when the first method uses a password', () => {
    expect(planSignIn([directory, keycloak]).passwordFirst).toBe(true)
  })
})

describe('fetchLoginMethods', () => {
  it('asks the public route without a token or cookies', async () => {
    const fetcher = answer({ methods: [keycloak] })

    expect(await fetchLoginMethods('/api', fetcher)).toEqual([keycloak])
    const [url, init] = fetcher.mock.calls[0]!
    expect(url).toBe('/api/v1/login-methods')
    expect(init?.credentials).toBe('omit')
    expect(init?.headers).not.toHaveProperty('Authorization')
  })

  it('leaves out a kind that it does not know', async () => {
    const fetcher = answer({ methods: [{ id: '9', kind: 'OTHER', name: 'Otro' }, google] })
    expect(await fetchLoginMethods('/api', fetcher)).toEqual([google])
  })

  it.each([
    ['an error of the server', answer({}, 503)],
    ['an answer without methods', answer({ other: true })],
    ['an empty list', answer({ methods: [] })],
    ['no network', vi.fn<typeof fetch>(() => Promise.reject(new TypeError('offline')))],
  ])('answers null with %s', async (_, fetcher) => {
    expect(await fetchLoginMethods('/api', fetcher)).toBeNull()
  })
})
