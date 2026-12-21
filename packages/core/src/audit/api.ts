import type { ApiClient } from '../api'
import type {
  AnomalyAlertPage,
  AnomalyType,
  AuditRecord,
  AuditRecordPage,
  IntegrityCheckpointPage,
  IntegrityVerification,
  RecordFilter,
} from './contract'

export type * from './contract'

/** The largest page that the service gives. */
export const MAX_PAGE = 200

export interface PageOptions {
  /** From 1 to 200; the service gives 50 without it. */
  limit?: number
  /** The `nextCursor` of the previous page. */
  cursor?: string
}

/** Only what has a value goes in the address. */
function query(params: Record<string, string | number | undefined>) {
  const parts = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
  return parts.length > 0 ? `?${parts.join('&')}` : ''
}

/** The records of the institution, the most recent first. Every query is itself recorded as an access to the log. */
export const listAuditRecords = (api: ApiClient, filter: RecordFilter = {}, page: PageOptions = {}) =>
  api.send<AuditRecordPage>('GET', `/v1/audit-records${query({ ...filter, ...page })}`)

export const readAuditRecord = (api: ApiClient, recordId: string) =>
  api.send<AuditRecord>('GET', `/v1/audit-records/${encodeURIComponent(recordId)}`)

/** The signed checkpoints, the most recent first. */
export const listIntegrityCheckpoints = (api: ApiClient, page: PageOptions = {}) =>
  api.send<IntegrityCheckpointPage>('GET', `/v1/integrity-checkpoints${query({ ...page })}`)

/** Recalculates the chain and the signatures from a record (the first without it). It changes nothing. */
export const verifyIntegrity = (api: ApiClient, fromRecordNumber?: number) =>
  api.send<IntegrityVerification>('POST', '/v1/integrity-verifications', fromRecordNumber ? { fromRecordNumber } : {})

export const listAnomalyAlerts = (api: ApiClient, type?: AnomalyType, page: PageOptions = {}) =>
  api.send<AnomalyAlertPage>('GET', `/v1/anomaly-alerts${query({ type, ...page })}`)
