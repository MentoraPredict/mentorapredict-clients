import { createTenantDemo } from '@mentorapredict/core/tenant/demo'
import { createApiClient } from '@/api/client'

/**
 * An API client that answers like `tenant-service`, with the invented data of the demo, with no server.
 * `hide` removes a field of the institution from the answers, as when it is not registered.
 */
export function tenantApi({ hide }: { hide?: string } = {}) {
  const handle = createTenantDemo()
  return createApiClient('/api', () => Promise.resolve('fake-token'), (input, init) => {
    const path = String(input).replace(/^\/api/, '')
    const answer = handle(init?.method ?? 'GET', path, init?.body ? JSON.parse(String(init.body)) : undefined)
    const body = hide && path === '/v1/institution' && answer ? { ...(answer.body as object), [hide]: undefined } : answer?.body
    return Promise.resolve(new Response(answer ? JSON.stringify(body) : null, { status: answer?.status ?? 503 }))
  })
}

/** The same demo, with changes made before the screen opens. */
export async function preparedApi(
  prepare: (send: (method: 'PATCH' | 'PUT', path: string, body: unknown) => Promise<unknown>) => Promise<void>,
) {
  const api = tenantApi()
  await prepare((method, path, body) => api.send(method, path, body))
  return api
}