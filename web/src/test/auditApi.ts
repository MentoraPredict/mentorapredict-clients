import { createAuditDemo, type AuditDemoOptions } from '@mentorapredict/core/audit/demo'
import { createIdentityDemo } from '@mentorapredict/core/identity/demo'
import { createApiClient } from '@/api/client'

/**
 * An API client that answers like `audit-service`, with the invented records of the demo, and like
 * `identity-service` for the names of the people, with no server. The same client keeps the same log.
 */
export function auditApi(options: AuditDemoOptions = {}) {
  const servers = [createAuditDemo(options), createIdentityDemo()]
  return createApiClient('/api', () => Promise.resolve('fake-token'), (input, init) => {
    const path = String(input).replace(/^\/api/, '')
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    const answer = servers.map((server) => server(init?.method ?? 'GET', path, body)).find(Boolean)
    return Promise.resolve(new Response(answer ? JSON.stringify(answer.body) : null, { status: answer?.status ?? 503 }))
  })
}
