import { readConfig } from './config'

const settings = { EXPO_PUBLIC_OIDC_ISSUER: ' http://localhost:8180/realms/mentora/ ', EXPO_PUBLIC_OIDC_CLIENT_ID: 'mentora-mobile' }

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
