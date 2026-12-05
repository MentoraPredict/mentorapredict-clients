import { readAccessClaims } from '@mentorapredict/core/claims'
import {
  AuthRequest,
  CodeChallengeMethod,
  Prompt,
  ResponseType,
  TokenError,
  TokenTypeHint,
  exchangeCodeAsync,
  fetchDiscoveryAsync,
  makeRedirectUri,
  refreshAsync,
  revokeAsync,
  type DiscoveryDocument,
  type TokenResponse,
} from 'expo-auth-session'
import { isRunningInExpoGo } from 'expo'
import Constants from 'expo-constants'
import * as WebBrowser from 'expo-web-browser'
import type { OidcConfig } from '@/config'
import type { AuthClient, ResumeResult, Session, SignInResult } from './authClient'
import type { TokenStore } from './tokenStore'

const TIMEOUT_MS = 15_000
/** A token this close to its expiry is renewed before it is used. */
const MARGIN_MS = 30_000

// The preview in the browser comes back to a window that has to close itself. A phone ignores it.
WebBrowser.maybeCompleteAuthSession()

/** The requests of expo-auth-session have no time limit of their own. */
function limited<T>(request: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('The provider did not answer.')), TIMEOUT_MS)
    request.then(resolve, reject).finally(() => clearTimeout(timer))
  })
}

/**
 * `mentorapredict://callback` in an installed build, `exp://<address>/--/callback` in Expo Go.
 * Expo Go cannot open the scheme of the application and, with SDK 58, makeRedirectUri returns it
 * there too: its address is built from the development server.
 */
function returnAddress() {
  const server = isRunningInExpoGo() ? Constants.expoConfig?.hostUri : undefined
  return server ? `exp://${server}/--/callback` : makeRedirectUri({ scheme: 'mentorapredict', path: 'callback' })
}

/**
 * Authorization code with PKCE (S256) in the browser of the system (MPC-620). The access token stays
 * in memory; only the refresh token is kept, in the secure store of the phone.
 */
export function createOidcAuthClient(config: OidcConfig, store: TokenStore): AuthClient {
  const redirectUri = returnAddress()
  let discovered: DiscoveryDocument | null = null
  let access: { token: string; expiresAt: number } | null = null
  let renewal: Promise<ResumeResult> | null = null
  /** Changes when the session changes: an answer that arrives late is thrown away. */
  let generation = 0

  async function discover() {
    if (discovered) return discovered
    const document = await limited(fetchDiscoveryAsync(config.issuer))
    if (!document.authorizationEndpoint || !document.tokenEndpoint) throw new Error('The issuer did not describe itself.')
    discovered = document
    return document
  }

  async function keep(response: TokenResponse): Promise<Session> {
    const claims = readAccessClaims(response.accessToken)
    // The provider rotates the refresh token: the previous one must never be used again.
    if (response.refreshToken) await store.write(response.refreshToken).catch(() => store.clear().catch(() => undefined))
    access = { token: response.accessToken, expiresAt: Date.now() + (response.expiresIn ?? 60) * 1000 }
    return { claims }
  }

  async function exchangeStored(): Promise<ResumeResult> {
    const started = generation
    const refreshToken = await store.read().catch(() => null)
    if (!refreshToken) return { status: 'none' }
    try {
      const response = await limited(refreshAsync({ clientId: config.clientId, refreshToken }, await discover()))
      if (started !== generation) return { status: 'none' }
      return { status: 'signed-in', session: await keep(response) }
    } catch (error) {
      if (started !== generation) return { status: 'none' }
      // Only a rejected refresh token ends the session. Anything else can be tried again.
      if (!(error instanceof TokenError && error.code === 'invalid_grant')) return { status: 'unavailable' }
      access = null
      await store.clear().catch(() => undefined)
      return { status: 'none' }
    }
  }

  /** One renewal at a time: presenting a rotated token twice would revoke the whole session. */
  function renew() {
    renewal ??= exchangeStored().finally(() => {
      renewal = null
    })
    return renewal
  }

  return {
    resume: renew,

    async signIn(): Promise<SignInResult> {
      try {
        const discovery = await discover()
        const request = new AuthRequest({
          clientId: config.clientId,
          redirectUri,
          scopes: ['openid'],
          responseType: ResponseType.Code,
          usePKCE: true,
          codeChallengeMethod: CodeChallengeMethod.S256,
          // The browser may remember the last person: signing in always asks who it is.
          prompt: Prompt.Login,
        })
        const result = await request.promptAsync(discovery)
        if (result.type === 'cancel' || result.type === 'dismiss' || result.type === 'locked') return { status: 'cancelled' }
        if (result.type !== 'success' || !result.params.code || !request.codeVerifier) return { status: 'failed' }
        const response = await limited(
          exchangeCodeAsync(
            { clientId: config.clientId, code: result.params.code, redirectUri, extraParams: { code_verifier: request.codeVerifier } },
            discovery,
          ),
        )
        generation += 1
        return { status: 'signed-in', session: await keep(response) }
      } catch (error) {
        return { status: error instanceof TokenError ? 'failed' : 'unavailable' }
      }
    },

    async signOut() {
      generation += 1
      access = null
      const refreshToken = await store.read().catch(() => null)
      await store.clear().catch(() => undefined)
      if (!refreshToken) return
      try {
        await limited(
          revokeAsync({ clientId: config.clientId, token: refreshToken, tokenTypeHint: TokenTypeHint.RefreshToken }, await discover()),
        )
      } catch {
        // Without an answer the phone has already forgotten the token, and the session expires.
      }
    },

    async getAccessToken() {
      if (access && access.expiresAt - Date.now() > MARGIN_MS) return access.token
      const outcome = await renew()
      if (outcome.status === 'signed-in') return access?.token ?? null
      if (outcome.status === 'none') return null
      if (access && access.expiresAt > Date.now()) return access.token
      throw new Error('The session cannot be renewed now.')
    },
  }
}
