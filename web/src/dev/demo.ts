import { createTenantDemo } from '@mentorapredict/core/tenant/demo'
import { createApiClient } from '@/api/client'
import type { AuthClient, SessionListener } from '@/auth/authClient'
import { INSTITUTION_ROLES } from '@/auth/roles'

/**
 * Development only, with `VITE_DEMO=true`: signs in an invented person with every role of an
 * institution, chosen in the user menu, and answers the routes of tenant-service in memory, to see the
 * screens without any server.
 */
export function createDemo() {
  const claims = { sub: 'demo-person', tid: 'demo-institution', roles: Object.keys(INSTITUTION_ROLES), idp: 'prueba' }
  let listener: SessionListener | null = null
  const enter = () => listener?.onRenewed({ claims })
  const auth: AuthClient = {
    canResume: () => true,
    // The silent attempt of the first load has nothing to do: the session starts when subscribing.
    signIn: async (_, options) => {
      if (!options?.silent) enter()
    },
    completeSignIn: async () => ({ status: 'signed-in', session: { claims }, returnTo: '/' }),
    signOut: async () => listener?.onSignedOut?.(),
    getAccessToken: async () => 'demo',
    subscribe: (next) => {
      listener = next
      queueMicrotask(enter)
      return () => {
        listener = null
      }
    },
  }
  const tenant = createTenantDemo()
  const api = createApiClient('', async () => 'demo', async (input, init) => {
    const answer = tenant(init?.method ?? 'GET', String(input), init?.body ? JSON.parse(String(init.body)) : undefined)
    return new Response(answer ? JSON.stringify(answer.body) : null, { status: answer?.status ?? 503 })
  })
  return { auth, api }
}
