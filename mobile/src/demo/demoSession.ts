import type { AuthClient } from '@/auth/authClient'

/** Development only: a test sign-in with a choice of roles. Nothing here talks to a server. */
export function createDemoAuthClient(): AuthClient {
  let signedIn = false
  return {
    async signIn({ roles = [] } = {}) {
      signedIn = true
      return {
        status: 'signed-in',
        session: {
          claims: {
            sub: 'aaaaaaaa-0000-4000-8000-000000000001',
            tid: 'bbbbbbbb-0000-4000-8000-000000000002',
            roles: [...roles],
            idp: 'propio',
            name: 'María López',
          },
        },
      }
    },
    async resume() {
      return { status: 'none' }
    },
    async signOut() {
      signedIn = false
    },
    async getAccessToken() {
      return signedIn ? 'demo-token' : null
    },
  }
}
