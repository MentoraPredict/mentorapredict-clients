import { base64Url, codeVerifierFrom, redirectSignInUrl } from '@mentorapredict/core/identity/redirectSignIn'
import type { PasswordCredentials, PasswordSignInOutcome } from '@mentorapredict/core/identity/signIn'
import { basePath } from '@/config/basePath'
import type { AuthClient, SessionListener } from './authClient'
import type { DesktopBridge } from './desktop'
import { createLocalWebSession } from './localWebSession'
import { safeReturnTo } from './returnTo'

/** What must survive the redirect: identity-service returns no state of the application. */
const PENDING = 'mp.redirect-sign-in'

interface Pending {
  codeVerifier: string
  returnTo: string
}

async function challengeOf(codeVerifier: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier))
  return base64Url(btoa(String.fromCharCode(...new Uint8Array(digest))))
}

function takePending(): Pending | null {
  const stored = window.sessionStorage.getItem(PENDING)
  window.sessionStorage.removeItem(PENDING)
  return stored ? (JSON.parse(stored) as Pending) : null
}

/**
 * The only issuer of the sessions is identity-service: with a user name and a password typed here,
 * or after the page of Keycloak. `go` loads another page. Inside the desktop application, that page
 * opens in the browser of the computer.
 */
export function createWebAuth(
  baseUrl: string,
  go: (url: string) => void = (url) => window.location.assign(url),
  desktop?: DesktopBridge,
) {
  const session = createLocalWebSession(baseUrl)
  let active = false
  let listener: SessionListener | null = null

  const client: AuthClient = {
    canResume: () => session.canResume(),
    async resume() {
      const result = await session.resume()
      if (result.status === 'signed-in') {
        active = true
        listener?.onRenewed({ claims: result.claims })
      } else if (result.status === 'rejected') listener?.onExpired()
      else throw new Error('Session renewal unavailable')
    },
    async signIn(returnTo, methodId) {
      // Without a method the person has to choose one again, on the sign-in screen.
      if (methodId === undefined) {
        active = false
        listener?.onSignedOut?.()
        await session.signOut().catch(() => undefined)
        return
      }
      const codeVerifier = codeVerifierFrom(crypto.getRandomValues(new Uint8Array(32)))
      const codeChallenge = await challengeOf(codeVerifier)
      const pending: Pending = { codeVerifier, returnTo: safeReturnTo(returnTo) }
      window.sessionStorage.setItem(PENDING, JSON.stringify(pending))
      const returnUri = desktop?.returnUri ?? `${window.location.origin}${basePath}/callback`
      const url = redirectSignInUrl(baseUrl, { methodId, client: 'WEB', returnUri, codeChallenge })
      if (desktop) await desktop.openSignIn(url)
      else go(url)
    },
    async completeSignIn() {
      const pending = takePending()
      const code = new URLSearchParams(window.location.search).get('code')
      // Without a code the person came back with `error=access_denied`.
      if (!pending || !code) throw new Error('The sign-in was not completed')
      const result = await session.signInWithCode({ code, codeVerifier: pending.codeVerifier })
      if (result.status !== 'signed-in') throw new Error('The sign-in was rejected')
      active = true
      return { session: { claims: result.claims }, returnTo: safeReturnTo(pending.returnTo) }
    },
    // identity-service also closes the session of Keycloak: the next sign-in asks for the password.
    async signOut() {
      active = false
      await session.signOut()
      go(`${basePath}/signed-out`)
    },
    async getAccessToken() {
      if (!active) return null
      const token = await session.getAccessToken()
      if (!token) {
        active = false
        listener?.onExpired()
      }
      return token
    },
    subscribe(next) {
      listener = next
      return () => {
        listener = null
      }
    },
  }

  async function password(credentials: PasswordCredentials): Promise<PasswordSignInOutcome> {
    const result = await session.signIn(credentials).catch(() => ({ status: 'unavailable' as const }))
    if (result.status === 'signed-in') {
      active = true
      listener?.onRenewed({ claims: result.claims })
      return 'signed-in'
    }
    if (result.status === 'temporary-password' || result.status === 'invalid-password' || result.status === 'rate-limited' || result.status === 'rejected') return result.status
    return 'unavailable'
  }

  function emergency(accessToken: string, expiresAt: string) {
    try {
      const claims = session.adopt(accessToken, expiresAt)
      active = true
      listener?.onRenewed({ claims })
      return true
    } catch {
      return false
    }
  }

  return { client, password, emergency }
}
