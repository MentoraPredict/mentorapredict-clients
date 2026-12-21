import { createIntegrationsDemo } from '@mentorapredict/core/integrations/demo'
import { createApiClient } from '@/api/client'

/**
 * An API client that answers like the proposed `integration-service`, with the invented connections of the demo,
 * with no server. The same client keeps the same connections, so a test can change one and read it again.
 */
export function integrationsApi() {
  const server = createIntegrationsDemo()
  return createApiClient('/api', () => Promise.resolve('fake-token'), (input, init) => {
    const path = String(input).replace(/^\/api/, '')
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    const answer = server(init?.method ?? 'GET', path, body)
    return Promise.resolve(new Response(answer ? JSON.stringify(answer.body) : null, { status: answer?.status ?? 503 }))
  })
}
