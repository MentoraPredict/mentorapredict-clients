import { base64Url, codeVerifierFrom, redirectSignInUrl } from '@mentorapredict/core/identity/redirectSignIn'
import type { PasswordCredentials, PasswordSignInOutcome } from '@mentorapredict/core/identity/signIn'
import { isRunningInExpoGo } from 'expo'
import Constants from 'expo-constants'
import * as Crypto from 'expo-crypto'
import * as WebBrowser from 'expo-web-browser'
import { Platform } from 'react-native'
import type { AuthClient, ResumeResult, SignInResult } from './authClient'
import { createLocalMobileSession } from './localMobileSession'
import type { TokenStore } from './tokenStore'

// The preview in the browser comes back to a window that has to close itself. A phone ignores it.
WebBrowser.maybeCompleteAuthSession()

/**
 * `mentorapredict://callback` in an installed build, `exp://<address>/--/callback` in Expo Go, which
 * cannot open the scheme of the application. identity-service only returns to the addresses of its
 * `IDN_SIGN_IN_RETURN_URLS`, compared exactly.
 */
export function returnAddress() {
  if (Platform.OS === 'web') return `${window.location.origin}/callback`
  const server = isRunningInExpoGo() ? Constants.expoConfig?.hostUri : undefined
  return server ? `exp://${server}/--/callback` : 'mentorapredict://callback'
}

/**
 * The only issuer of the sessions is identity-service: with a user name and a password typed here, or
 * after the page of Keycloak in the browser of the system. The access token stays in memory; only the
 * refresh token is kept, in the secure store of the phone.
 */
export function createMobileAuth(baseUrl: string, store: TokenStore): AuthClient {
  const session = createLocalMobileSession(baseUrl, store)
  let active = false
  let expired: (() => void) | null = null

  return {
    onExpired(listener) {
      expired = listener
      return () => {
        expired = null
      }
    },
    async signIn({ methodId } = {}): Promise<SignInResult> {
      if (!methodId) return { status: 'failed' }
      try {
        const codeVerifier = codeVerifierFrom(Crypto.getRandomBytes(32))
        const digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, codeVerifier, {
          encoding: Crypto.CryptoEncoding.BASE64,
        })
        const returnUri = returnAddress()
        const url = redirectSignInUrl(baseUrl, { methodId, client: 'MOBILE', returnUri, codeChallenge: base64Url(digest) })
        const answer = await WebBrowser.openAuthSessionAsync(url, returnUri)
        if (answer.type !== 'success') return { status: 'cancelled' }
        // Without a code the person came back with `error=access_denied`.
        const code = new URL(answer.url).searchParams.get('code')
        if (!code) return { status: 'failed' }
        const result = await session.signInWithCode({ code, codeVerifier })
        if (result.status === 'signed-in') {
          active = true
          return { status: 'signed-in', session: { claims: result.claims } }
        }
        return { status: result.status === 'rejected' || result.status === 'invalid' ? 'failed' : 'unavailable' }
      } catch {
        return { status: 'unavailable' }
      }
    },
    async passwordSignIn(credentials: PasswordCredentials) {
      const result = await session.signIn(credentials).catch(() => ({ status: 'unavailable' as const }))
      if (result.status === 'signed-in') {
        active = true
        return { status: 'signed-in' as const, session: { claims: result.claims } }
      }
      const status: Exclude<PasswordSignInOutcome, 'signed-in'> =
        result.status === 'temporary-password' || result.status === 'invalid-password' || result.status === 'rate-limited' || result.status === 'rejected' ? result.status : 'unavailable'
      return { status }
    },
    async resume(): Promise<ResumeResult> {
      if (!(await store.read().catch(() => null))) return { status: 'none' }
      const result = await session.resume().catch(() => ({ status: 'unavailable' as const }))
      if (result.status === 'signed-in') {
        active = true
        return { status: 'signed-in', session: { claims: result.claims } }
      }
      return { status: result.status === 'rejected' ? 'none' : 'unavailable' }
    },
    // identity-service also closes the session of Keycloak: the next sign-in asks for the password.
    async signOut() {
      active = false
      await session.signOut()
    },
    async getAccessToken() {
      if (!active) return null
      const token = await session.getAccessToken()
      if (!token) {
        active = false
        expired?.()
      }
      return token
    },
  }
}
