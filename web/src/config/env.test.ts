import { describe, expect, it } from 'vitest'
import { readConfig } from './env'

describe('readConfig', () => {
  it('reads the public settings', () => {
    expect(
      readConfig({
        VITE_OIDC_ISSUER: ' http://localhost:8180/realms/mentora ',
        VITE_OIDC_CLIENT_ID: 'mentora-web',
        VITE_INSTITUTION_NAME: 'Unidad Educativa Pichincha',
        VITE_API_BASE_URL: 'https://api.example.test/',
      } as unknown as ImportMetaEnv),
    ).toEqual({
      oidc: { issuer: 'http://localhost:8180/realms/mentora', clientId: 'mentora-web' },
      institutionName: 'Unidad Educativa Pichincha',
      activeModules: [],
      apiBaseUrl: 'https://api.example.test',
    })
  })

  it('has no sign-in settings when one is missing', () => {
    expect(readConfig({ VITE_OIDC_ISSUER: 'http://x' } as unknown as ImportMetaEnv).oidc).toBeNull()
    expect(readConfig({} as ImportMetaEnv)).toEqual({
      oidc: null,
      institutionName: null,
      activeModules: [],
      apiBaseUrl: '/api',
    })
  })
})
