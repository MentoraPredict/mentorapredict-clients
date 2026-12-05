import { readAccessClaims } from '@mentorapredict/core/claims'
import { createLocalSession, createLocalSessionApi, type SignInRequest } from '@mentorapredict/core/identity/localSession'
import type { TokenStore } from './tokenStore'

/** Local tokens use a distinct secure-store key from the OIDC provider. */
export function createLocalMobileSession(baseUrl: string, store: TokenStore) {
  const local = createLocalSession(createLocalSessionApi(baseUrl, 'MOBILE'), 'MOBILE', store)

  async function toResult(result: Awaited<ReturnType<typeof local.resume>>) {
    if (result.status !== 'success') return result
    try {
      return { status: 'signed-in' as const, claims: readAccessClaims(result.session.accessToken) }
    } catch {
      await local.signOut()
      return { status: 'unavailable' as const }
    }
  }

  return {
    async signIn(credentials: Omit<SignInRequest, 'client'>) {
      return toResult(await local.signIn(credentials))
    },
    async resume() {
      return toResult(await local.resume())
    },
    getAccessToken: local.getAccessToken,
    signOut: local.signOut,
  }
}
