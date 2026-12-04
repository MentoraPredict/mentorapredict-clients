import { describe, expect, it } from 'vitest'
import { readConfig } from './env'

const read = (env: object, hostname = 'web.example.test') => readConfig(env as ImportMetaEnv, hostname)

describe('readConfig', () => {
  it('reads the public settings', () => {
    expect(
      read({
        VITE_OIDC_ISSUER: ' http://localhost:8180/realms/mentora ',
        VITE_OIDC_CLIENT_ID: 'mentora-web',
        VITE_INSTITUTION_NAME: 'Unidad Educativa Pichincha',
        VITE_API_BASE_URL: 'https://api.example.test/',
      }),
    ).toEqual({
      oidc: { issuer: 'http://localhost:8180/realms/mentora', clientId: 'mentora-web' },
      institutionName: 'Unidad Educativa Pichincha',
      activeModules: [],
      apiBaseUrl: 'https://api.example.test',
    })
  })

  it('has no sign-in settings when one is missing', () => {
    expect(read({ VITE_OIDC_ISSUER: 'http://x' }).oidc).toBeNull()
    expect(read({})).toEqual({
      oidc: null,
      institutionName: null,
      activeModules: [],
      apiBaseUrl: null,
    })
  })

  it.each([undefined, '', '/api', 'api.example.test', 'http://api.example.test', 'https://'])(
    'does not accept %o as the API of a deployed build',
    (address) => {
      expect(read({ VITE_API_BASE_URL: address }).apiBaseUrl).toBeNull()
    },
  )

  it.each([
    ['the development server, from any name', { DEV: true }, '192.0.2.10'],
    ['a build served on localhost', {}, 'localhost'],
    ['a build served on the loopback address', {}, '127.0.0.1'],
  ])('keeps /api on %s', (_, env, hostname) => {
    expect(read(env, hostname).apiBaseUrl).toBe('/api')
    expect(read({ ...env, VITE_API_BASE_URL: 'http://localhost:8081/' }, hostname).apiBaseUrl).toBe('http://localhost:8081')
  })
})
