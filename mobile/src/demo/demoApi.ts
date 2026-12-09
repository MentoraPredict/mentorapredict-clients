import { createTenantDemo } from '@mentorapredict/core/tenant/demo'

/** Development only: answers like identity-service, with invented data that lives in memory. */
export const DEMO_USER = '99999999-8888-4777-8666-555555555555'

const CUSTOM_ID = '3f2b8c1e-5a4d-4e7b-9c0a-1b2c3d4e5f60'

const answer = (status: number, body: unknown) =>
  ({ ok: status < 300, status, json: async () => body }) as Response

export function createDemoFetch(delayMs = 500): typeof fetch {
  const tenant = createTenantDemo()
  return async (input, init) => {
    await new Promise((done) => setTimeout(done, delayMs))
    const path = String(input).replace(/^.*?\/v1\//, '/v1/')
    const method = init?.method ?? 'GET'
    const invented = tenant(method, path, init?.body ? JSON.parse(String(init.body)) : undefined)
    if (invented) return answer(invented.status, invented.body)
    const user = path.match(/^\/v1\/users\/([^/]+)\/(roles|session-revocations)$/)
    if (user) {
      const [, userId = '', resource] = user
      if (userId.endsWith('0404')) return answer(404, {})
      if (userId.endsWith('0503')) return answer(503, {})
      if (resource === 'roles' && method === 'GET')
        return answer(200, { userId, roles: userId === DEMO_USER ? ['DOC', `CUSTOM:${CUSTOM_ID}`] : [] })
      if (resource === 'session-revocations' && method === 'POST')
        return answer(200, { userId, revokedAt: new Date().toISOString() })
    }
    if (path === '/v1/password-changes' && method === 'POST') return answer(204, null)
    if (path === '/v1/roles' && method === 'GET')
      return answer(200, { roles: [{ id: CUSTOM_ID, name: 'Apoyo de secretaría', token: `CUSTOM:${CUSTOM_ID}`, permissions: [] }] })
    return answer(404, {})
  }
}
