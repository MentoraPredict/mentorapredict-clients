import type { PasswordCredentials, PasswordSignInOutcome } from '@mentorapredict/core/identity/signIn'
import type { AuthClient, ResumeResult } from './authClient'
import { createLocalMobileSession } from './localMobileSession'
import type { TokenStore } from './tokenStore'

export function createCombinedMobileAuth(oidc: AuthClient, baseUrl: string, localStore: TokenStore): AuthClient {
  const local = createLocalMobileSession(baseUrl, localStore)
  let localActive = false
  let expired: (() => void) | null = null
  return {
    onExpired(listener) { expired = listener; return () => { expired = null } },
    async signIn(roles) {
      // A session that cannot be closed now does not stop the sign-in with Keycloak: it expires.
      if (await localStore.read()) await local.signOut().catch(() => undefined)
      localActive = false
      return oidc.signIn(roles)
    },
    async passwordSignIn(credentials: PasswordCredentials) {
      const result = await local.signIn(credentials).catch(() => ({ status: 'unavailable' as const }))
      if (result.status === 'signed-in') {
        await oidc.signOut()
        localActive = true
        return { status: 'signed-in' as const, session: { claims: result.claims } }
      }
      const status: Exclude<PasswordSignInOutcome, 'signed-in'> =
        result.status === 'temporary-password' || result.status === 'invalid-password' || result.status === 'rate-limited' || result.status === 'rejected' ? result.status : 'unavailable'
      return { status }
    },
    async resume(): Promise<ResumeResult> {
      if (!(await localStore.read())) return oidc.resume()
      const result = await local.resume().catch(() => ({ status: 'unavailable' as const }))
      if (result.status === 'signed-in') {
        localActive = true
        return { status: 'signed-in', session: { claims: result.claims } }
      }
      return { status: result.status === 'rejected' ? 'none' : 'unavailable' }
    },
    async signOut() {
      if (localActive) { localActive = false; await local.signOut() }
      else await oidc.signOut()
    },
    async getAccessToken() {
      if (!localActive) return oidc.getAccessToken()
      const token = await local.getAccessToken()
      if (!token) { localActive = false; expired?.() }
      return token
    },
  }
}
