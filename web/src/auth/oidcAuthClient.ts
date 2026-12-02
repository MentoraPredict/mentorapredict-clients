import {
  ErrorResponse,
  InMemoryWebStorage,
  UserManager,
  WebStorageStateStore,
  type User,
} from 'oidc-client-ts'
import type { AuthClient, Session } from './authClient'
import { readAccessClaims } from './claims'
import { safeReturnTo } from './returnTo'

/** A flag without any token or personal data. */
const RESUME_HINT = 'mp.session-hint'

interface RedirectState {
  returnTo: string
  silent: boolean
}

const toSession = (user: User): Session => ({ claims: readAccessClaims(user.access_token) })

export function createOidcAuthClient(config: { issuer: string; clientId: string }): AuthClient {
  const origin = window.location.origin

  const manager = new UserManager({
    authority: config.issuer,
    client_id: config.clientId,
    redirect_uri: `${origin}/callback`,
    post_logout_redirect_uri: `${origin}/sesion-cerrada`,
    response_type: 'code', // Authorization code with PKCE (S256).
    scope: 'openid',
    // Tokens stay in memory only (DOC-UXD-04, section 5).
    userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
    // The state and the PKCE verifier must survive the redirect. They are not tokens.
    stateStore: new WebStorageStateStore({ store: window.sessionStorage }),
    automaticSilentRenew: true, // Uses the refresh token.
    monitorSession: false, // Hidden iframes are blocked with third-party cookies.
    revokeTokensOnSignout: true,
  })

  return {
    canResume: () => window.sessionStorage.getItem(RESUME_HINT) !== null,

    async signIn(returnTo, { silent = false } = {}) {
      const state: RedirectState = { returnTo: safeReturnTo(returnTo), silent }
      await manager.signinRedirect({ state, ...(silent && { prompt: 'none' }) })
    },

    async completeSignIn() {
      try {
        const user = await manager.signinRedirectCallback()
        const session = toSession(user)
        window.sessionStorage.setItem(RESUME_HINT, '1')
        const state = user.state as RedirectState | undefined
        return { status: 'signed-in', session, returnTo: safeReturnTo(state?.returnTo) }
      } catch (error) {
        if (error instanceof ErrorResponse) {
          const state = error.state as RedirectState | undefined
          if (state?.silent) {
            window.sessionStorage.removeItem(RESUME_HINT)
            return { status: 'login-required', returnTo: safeReturnTo(state.returnTo) }
          }
        }
        throw error
      }
    },

    async signOut() {
      window.sessionStorage.removeItem(RESUME_HINT)
      await manager.signoutRedirect()
    },

    async getAccessToken() {
      const user = await manager.getUser()
      return user && !user.expired ? user.access_token : null
    },

    subscribe(listener) {
      const expire = () => {
        window.sessionStorage.removeItem(RESUME_HINT)
        void manager.removeUser()
        listener.onExpired()
      }
      const unsubscribe = [
        manager.events.addUserLoaded((user) => listener.onRenewed(toSession(user))),
        manager.events.addAccessTokenExpired(expire),
        // A rejected refresh token ends the session. A network error waits for the expiry.
        manager.events.addSilentRenewError((error) => {
          if (error instanceof ErrorResponse && error.error === 'invalid_grant') expire()
        }),
      ]
      return () => unsubscribe.forEach((stop) => stop())
    },
  }
}
