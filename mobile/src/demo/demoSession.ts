import type { AuthClient } from '@/auth/authClient'

/**
 * Development only. The real sign-in waits for the mobile client of the Keycloak realm (MPC-615),
 * and is built in MPC-620. Nothing here talks to a server.
 */
export function createDemoAuthClient(): AuthClient {
  let signedIn = false
  return {
    async signIn(roles) {
      signedIn = true
      return {
        claims: {
          sub: 'aaaaaaaa-0000-4000-8000-000000000001',
          tid: 'bbbbbbbb-0000-4000-8000-000000000002',
          roles: [...roles],
          idp: 'prueba',
        },
      }
    },
    async signOut() {
      signedIn = false
    },
    async getAccessToken() {
      return signedIn ? 'demo-token' : null
    },
  }
}
