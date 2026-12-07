import { describe, expect, it } from 'vitest'
import { readConfig } from './env'

const read = (env: object, hostname = 'web.example.test') => readConfig(env as ImportMetaEnv, hostname)

describe('readConfig', () => {
  it('reads the public settings', () => {
    expect(
      read({
        VITE_INSTITUTION_NAME: ' Unidad Educativa Pichincha ',
        VITE_API_BASE_URL: 'https://api.example.test/',
      }),
    ).toEqual({
      institutionName: 'Unidad Educativa Pichincha',
      activeModules: [],
      apiBaseUrl: 'https://api.example.test',
    })
  })

  it('leaves out what is not configured', () => {
    expect(read({})).toEqual({ institutionName: null, activeModules: [], apiBaseUrl: null })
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
