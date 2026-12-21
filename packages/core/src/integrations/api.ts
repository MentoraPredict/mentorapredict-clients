import type { ApiClient } from '../api'
import type {
  DeliveryFilter,
  DeliveryPage,
  Integration,
  IntegrationChange,
  IntegrationKind,
  IntegrationList,
  IntegrationRequest,
  IntegrationTest,
} from './contract'

export type * from './contract'

/** The most that a page of deliveries has. */
export const MAX_PAGE = 100

export interface PageOptions {
  limit?: number
  cursor?: string
}

/** Only what has a value goes in the address. */
function query(params: Record<string, string | number | undefined>) {
  const parts = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
  return parts.length > 0 ? `?${parts.join('&')}` : ''
}

export const listIntegrations = (api: ApiClient, kind?: IntegrationKind) =>
  api.send<IntegrationList>('GET', `/v1/integrations${query({ kind })}`)

export const readIntegration = (api: ApiClient, id: string) => api.send<Integration>('GET', `/v1/integrations/${encodeURIComponent(id)}`)

export const createIntegration = (api: ApiClient, request: IntegrationRequest) => api.send<Integration>('POST', '/v1/integrations', request)

/** Changes only what the request has. An empty `secret` is not sent: it would leave the stored one as it is. */
export const changeIntegration = (api: ApiClient, id: string, change: IntegrationChange) =>
  api.send<Integration>('PATCH', `/v1/integrations/${encodeURIComponent(id)}`, change)

/** Tries the connection now. It answers with the result even when the other side failed. */
export const testIntegration = (api: ApiClient, id: string) =>
  api.send<IntegrationTest>('POST', `/v1/integrations/${encodeURIComponent(id)}/tests`, {})

export const listDeliveries = (api: ApiClient, filter: DeliveryFilter = {}, page: PageOptions = {}) =>
  api.send<DeliveryPage>('GET', `/v1/integration-deliveries${query({ ...filter, ...page })}`)
