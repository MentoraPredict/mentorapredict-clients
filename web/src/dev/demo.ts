import { createAuditDemo } from '@mentorapredict/core/audit/demo'
import { createIdentityDemo } from '@mentorapredict/core/identity/demo'
import { createIntegrationsDemo } from '@mentorapredict/core/integrations/demo'
import { DEMO_USER_ID } from '@mentorapredict/core/identity/demoUser'
import { createTenantDemo } from '@mentorapredict/core/tenant/demo'
import { createApiClient } from '@/api/client'
import type { AuthClient, SessionListener } from '@/auth/authClient'
import { INSTITUTION_ROLES } from '@/auth/roles'
import type { EmergencyAccess, SignInOptions } from '@/auth/signInOptions'

// A drawing in place of the photograph of an invented person.
const PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#cfd8ea"/><circle cx="20" cy="17" r="9" fill="#5b3a29"/><circle cx="20" cy="19" r="7.5" fill="#d9a27c"/><path d="M5 40c1-10 8-13 15-13s14 3 15 13z" fill="#37517e"/></svg>',
)}`

/** Any user name and password work with the code 123456; the installation secret can be any text. */
function demoEmergency(enter: () => void): EmergencyAccess {
  const rejected = { ok: false as const, failure: 'rejected' as const }
  return {
    api: {
      begin: async () => ({ ok: true, data: { secret: 'JBSWY3DPEHPK3PXP', provisioningUri: 'otpauth://totp/MentoraPredict:demo?secret=JBSWY3DPEHPK3PXP' } }),
      confirm: async ({ code }) => (code === '123456' ? { ok: true, data: true } : rejected),
      signIn: async ({ code }) => (code === '123456' ? { ok: true, data: { accessToken: 'demo', expiresAt: new Date(Date.now() + 300_000).toISOString() } } : rejected),
    },
    enter: () => {
      enter()
      return true
    },
  }
}

/**
 * Development only, with `VITE_DEMO=true`: signs in an invented person with every role of an
 * institution, chosen in the user menu, and answers the routes of tenant-service and the roles of
 * identity-service in memory, to see the
 * screens without any server. The audit log and the integrations are invented too.
 */
export function createDemo() {
  const claims = {
    sub: DEMO_USER_ID,
    tid: 'demo-institution',
    roles: Object.keys(INSTITUTION_ROLES),
    idp: 'prueba',
    name: 'María López',
    picture: PHOTO,
  }
  let listener: SessionListener | null = null
  const enter = () => listener?.onRenewed({ claims })
  const auth: AuthClient = {
    canResume: () => true,
    // After a reload there is nothing to do: the session starts when subscribing.
    resume: async () => {},
    signIn: async () => enter(),
    completeSignIn: async () => ({ session: { claims }, returnTo: '/' }),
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
  // `?demo-audit=tampered` makes the log look as if someone had changed a record, to see the failed check.
  const tampered = new URLSearchParams(globalThis.location?.search).get('demo-audit') === 'tampered'
  const servers = [createTenantDemo(), createAuditDemo(tampered ? { tamperedAt: 37 } : {}), createIntegrationsDemo(), createIdentityDemo()]
  const api = createApiClient('', async () => 'demo', async (input, init) => {
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    const answer = servers.map((server) => server(init?.method ?? 'GET', String(input), body)).find(Boolean)
    return new Response(answer ? JSON.stringify(answer.body) : null, { status: answer?.status ?? 503 })
  })
  // One button to come back after signing out.
  const signInOptions: SignInOptions = {
    loadMethods: () => Promise.resolve([{ id: 'demo', kind: 'KEYCLOAK', name: 'Demostración' }]),
    password: null,
    emergency: demoEmergency(enter),
  }
  return { auth, api, signInOptions }
}
