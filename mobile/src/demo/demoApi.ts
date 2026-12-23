import { createAuditDemo } from '@mentorapredict/core/audit/demo'
import { createClassroomDemo } from '@mentorapredict/core/classroom/demo'
import { createIdentityDemo } from '@mentorapredict/core/identity/demo'
import { createTenantDemo } from '@mentorapredict/core/tenant/demo'

/** Development only: answers like identity-service, with invented data that lives in memory. */
export const DEMO_USER = '99999999-8888-4777-8666-555555555555'

const CUSTOM_ID = '3f2b8c1e-5a4d-4e7b-9c0a-1b2c3d4e5f60'

const answer = (status: number, body: unknown) =>
  ({ ok: status < 300, status, json: async () => body }) as Response

/** The roles and the sessions of one user. */
function ofUser(method: string, path: string): Response | null {
  const [, userId = '', resource] = path.match(/^\/v1\/users\/([^/]+)\/(roles|session-revocations)$/) ?? []
  if (!userId) return null
  if (userId.endsWith('0404')) return answer(404, {})
  if (userId.endsWith('0503')) return answer(503, {})
  if (resource === 'roles' && method === 'GET') {
    return answer(200, { userId, roles: userId === DEMO_USER ? ['DOC', `CUSTOM:${CUSTOM_ID}`] : [] })
  }
  if (resource === 'session-revocations' && method === 'POST') {
    return answer(200, { userId, revokedAt: new Date().toISOString() })
  }
  return null
}

function ofAccount(method: string, path: string): Response | null {
  if (path === '/v1/password-changes' && method === 'POST') return answer(204, null)
  if (path === '/v1/roles' && method === 'GET') {
    return answer(200, { roles: [{ id: CUSTOM_ID, name: 'Apoyo de secretaría', token: `CUSTOM:${CUSTOM_ID}`, permissions: [] }] })
  }
  return null
}

export function createDemoFetch(delayMs = 500): typeof fetch {
  const tenant = createTenantDemo()
  const audit = createAuditDemo()
  const classroom = createClassroomDemo()
  const identity = createIdentityDemo()
  return async (input, init) => {
    await new Promise((done) => setTimeout(done, delayMs))
    const path = String(input).replace(/^.*?\/v1\//, '/v1/')
    const method = init?.method ?? 'GET'
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    const invented = tenant(method, path, body) ?? audit(method, path, body) ?? classroom(method, path, body)
    if (invented) return answer(invented.status, invented.body)
    const own = ofUser(method, path) ?? ofAccount(method, path)
    if (own) return own
    // The list of the accounts and everything else of identity-service.
    const listed = identity(method, path, body)
    return listed ? answer(listed.status, listed.body) : answer(404, {})
  }
}
