import { readConfig } from './config'

const settings = { EXPO_PUBLIC_OIDC_ISSUER: ' http://localhost:8180/realms/mentora/ ', EXPO_PUBLIC_OIDC_CLIENT_ID: 'mentora-mobile' }

describe('settings of the server', () => {
  it('reads the address of the API', () => {
    expect(readConfig({ EXPO_PUBLIC_API_BASE_URL: 'http://localhost:8081/' }, true).apiBaseUrl).toBe('http://localhost:8081')
    expect(readConfig({ EXPO_PUBLIC_API_BASE_URL: 'http://localhost:8081' }, false).apiBaseUrl).toBeNull()
    expect(readConfig({}, true).apiBaseUrl).toBeNull()
  })

  it('uses invented data only when asked for, and only while developing', () => {
    expect(readConfig({}, true).demo).toBe(false)
    expect(readConfig({ EXPO_PUBLIC_DEMO: 'true' }, true).demo).toBe(true)
    expect(readConfig({ EXPO_PUBLIC_DEMO: 'true' }, false).demo).toBe(false)
  })
})

describe('settings of the sign-in', () => {
  it('reads the issuer and the client, without the final slash', () => {
    expect(readConfig(settings, true).oidc).toEqual({ issuer: 'http://localhost:8180/realms/mentora', clientId: 'mentora-mobile' })
  })

  it('accepts only HTTPS in a production build', () => {
    expect(readConfig(settings, false).oidc).toBeNull()
    expect(readConfig({ ...settings, EXPO_PUBLIC_OIDC_ISSUER: 'https://id.example.test' }, false).oidc).not.toBeNull()
  })

  it.each([{}, { EXPO_PUBLIC_OIDC_ISSUER: 'localhost:8180', EXPO_PUBLIC_OIDC_CLIENT_ID: 'x' }, { ...settings, EXPO_PUBLIC_OIDC_CLIENT_ID: ' ' }])(
    'is not configured with %o',
    (incomplete) => {
      expect(readConfig(incomplete, true).oidc).toBeNull()
    },
  )
})
