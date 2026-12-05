import type { PasswordCredentials, PasswordSignInOutcome } from '@mentorapredict/core/identity/signIn'
import type { AuthClient, SessionListener } from './authClient'
import { createLocalWebSession } from './localWebSession'

/** Routes token requests to the provider that opened the current session. */
export function createCombinedWebAuth(oidc: AuthClient, baseUrl: string) {
  const local = createLocalWebSession(baseUrl)
  let localActive = false
  let listener: SessionListener | null = null
  const client: AuthClient = {
    canResume: () => local.canResume() || oidc.canResume(),
    async signIn(returnTo, options) {
      if (options?.silent && local.canResume()) {
        const result = await local.resume()
        if (result.status === 'signed-in') {
          localActive = true
          listener?.onRenewed({ claims: result.claims })
        } else if (result.status === 'rejected') listener?.onExpired()
        else throw new Error('Session renewal unavailable')
        return
      }
      if (local.canResume()) await local.signOut()
      localActive = false
      return oidc.signIn(returnTo, options)
    },
    completeSignIn: () => oidc.completeSignIn(),
    async signOut() {
      if (!localActive) return oidc.signOut()
      localActive = false
      await local.signOut()
      listener?.onSignedOut?.()
    },
    async getAccessToken() {
      if (!localActive) return oidc.getAccessToken()
      const token = await local.getAccessToken()
      if (!token) { localActive = false; listener?.onExpired() }
      return token
    },
    subscribe(next) {
      listener = next
      const stop = oidc.subscribe({
        onRenewed: (session) => { if (!localActive) next.onRenewed(session) },
        onExpired: () => { if (!localActive) next.onExpired() },
      })
      return () => { listener = null; stop() }
    },
  }

  async function password(credentials: PasswordCredentials): Promise<PasswordSignInOutcome> {
    const result = await local.signIn(credentials).catch(() => ({ status: 'unavailable' as const }))
    if (result.status === 'signed-in') {
      localActive = true
      listener?.onRenewed({ claims: result.claims })
      return 'signed-in'
    }
    if (result.status === 'temporary-password' || result.status === 'invalid-password' || result.status === 'rate-limited' || result.status === 'rejected') return result.status
    return 'unavailable'
  }

  return { client, password }
}
