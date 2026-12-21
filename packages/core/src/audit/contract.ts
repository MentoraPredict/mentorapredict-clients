/*
 * What audit-service answers (libs/contracts/openapi/audit-service.yaml of mentorapredict-services).
 * Records only get added: no route changes or deletes them. They hold identifiers and metadata, never
 * personal data.
 */

export type RecordKind = 'ACCESS' | 'CHANGE'
export type RecordOrigin = 'REPORTED' | 'DERIVED'
export type RecordResult = 'ALLOWED' | 'DENIED'
export type ActorType = 'USER' | 'SERVICE' | 'SYSTEM'

/**
 * The change of a field. A personal data comes only as a fingerprint (HMAC-SHA-256 in hexadecimal), so
 * it says that it changed and not what it was. Roles and parameters may carry the values.
 */
export interface FieldChange {
  field: string
  beforeFingerprint?: string
  afterFingerprint?: string
  before?: string
  after?: string
}

export interface AuditRecord {
  id: string
  /** Position in the chain of the institution, from 1 and with no gaps. */
  number: number
  kind: RecordKind
  origin: RecordOrigin
  /** The service that published it, such as identity-service. */
  producer: string
  /** Absent in the derived records. */
  producerSequence?: number
  actorType: ActorType
  /** Absent when the actor is the system. */
  actorId?: string
  resourceType: string
  resourceId: string
  /** The declared purpose, such as READ_PROFILE. */
  purpose: string
  result: RecordResult
  occurredAt: string
  recordedAt: string
  /** Only in the records of kind CHANGE. */
  changes?: FieldChange[]
  details?: Record<string, unknown>
  schemaVersion: number
  /** 64 zeros in the first record. */
  previousHash: string
  hash: string
}

export interface AuditRecordPage {
  items: AuditRecord[]
  /** Absent in the last page. It is not interpreted: it is sent back as it came. */
  nextCursor?: string
}

/** The filters of the query; they combine with AND. */
export interface RecordFilter {
  actorId?: string
  resourceType?: string
  resourceId?: string
  kind?: RecordKind
  producer?: string
  /** From, inclusive. */
  from?: string
  /** Until, exclusive. */
  to?: string
}

export interface IntegrityCheckpoint {
  id: string
  number: number
  fromRecordNumber: number
  toRecordNumber: number
  /** The hash of the last record that it covers. */
  recordsHash: string
  previousCheckpointHash: string
  signedAt: string
  /** The key that signed it, to know which one to verify with. */
  keyId: string
  /** Base64. */
  signature: string
}

export interface IntegrityCheckpointPage {
  items: IntegrityCheckpoint[]
  nextCursor?: string
}

export type VerificationReason =
  | 'RECORD_HASH_MISMATCH'
  | 'CHAIN_LINK_BROKEN'
  | 'MISSING_RECORD'
  | 'CHECKPOINT_SIGNATURE_INVALID'
  | 'CHECKPOINT_CHAIN_BROKEN'
  | 'CHECKPOINT_MISMATCH'

export interface IntegrityVerification {
  intact: boolean
  checkedFrom: number
  checkedTo: number
  checkpointsChecked: number
  firstBrokenRecordNumber?: number
  firstBrokenCheckpointNumber?: number
  reason?: VerificationReason
}

export type AnomalyType = 'UNUSUAL_ACCESS_VOLUME' | 'SEQUENCE_GAP' | 'SILENT_PRODUCER' | 'INTEGRITY_FAILURE'

/** An alert blocks nothing and authorizes nothing: it warns so that someone reviews. */
export interface AnomalyAlert {
  id: string
  type: AnomalyType
  detectedAt: string
  actorId?: string
  producer?: string
  /** What the detection measured, such as the count and the threshold, or the missing numbers. */
  details: Record<string, unknown>
}

export interface AnomalyAlertPage {
  items: AnomalyAlert[]
  nextCursor?: string
}

/** The answer of the service when it rejects a request (RFC 9457). */
export interface Problem {
  type?: string
  title?: string
  status?: number
  detail?: string
}
