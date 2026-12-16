import {
  createLocalSession,
  createLocalSessionApi,
  type LocalSessionResult,
  type RedirectSessionRequest,
  type SignInRequest,
} from '@mentorapredict/core/identity/localSession'
import { readAccessClaims } from '@mentorapredict/core/claims'

const HINT = 'mp.local-session-hint'
const LOCK = 'mp.local-session-rotation'

/** The hint contains no account data; access tokens remain in memory. */
export function createLocalWebSession(baseUrl: string) {
  const exclusive = <T,>(operation: () => Promise<T>): Promise<T> => {
    if (!navigator.locks) return Promise.reject(new Error('Web Locks is required to protect token rotation'))
    return navigator.locks.request(LOCK, operation)
  }
  const local = createLocalSession(createLocalSessionApi(baseUrl, 'WEB'), 'WEB', null, exclusive)

  async function opened(result: LocalSessionResult) {
    if (result.status !== 'success') return result
    try {
      const claims = readAccessClaims(result.session.accessToken)
      window.localStorage.setItem(HINT, '1')
      return { status: 'signed-in' as const, claims }
    } catch {
      await local.signOut()
      return { status: 'unavailable' as const }
    }
  }

  return {
    canResume: () => window.localStorage.getItem(HINT) === '1',
    signIn: async (credentials: Omit<SignInRequest, 'client'>) => opened(await local.signIn(credentials)),
    signInWithCode: async (grant: Omit<RedirectSessionRequest, 'client'>) => opened(await local.signInWithCode(grant)),
    /** The session of the emergency access: it is not resumed after a reload. */
    adopt(accessToken: string, expiresAt: string) {
      const claims = readAccessClaims(accessToken)
      window.localStorage.removeItem(HINT)
      local.adopt(accessToken, Date.parse(expiresAt))
      return claims
    },
    async resume() {
      const result = await local.resume().catch(() => ({ status: 'unavailable' as const }))
      if (result.status === 'success') {
        try { return { status: 'signed-in' as const, claims: readAccessClaims(result.session.accessToken) } }
        catch { return { status: 'unavailable' as const } }
      }
      if (result.status === 'rejected') window.localStorage.removeItem(HINT)
      return result
    },
    async getAccessToken() {
      const token = await local.getAccessToken()
      if (!token) window.localStorage.removeItem(HINT)
      return token
    },
    async signOut() {
      window.localStorage.removeItem(HINT)
      await local.signOut()
    },
  }
}
