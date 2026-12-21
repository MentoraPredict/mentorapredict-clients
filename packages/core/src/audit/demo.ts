import { DEMO_USER_ID } from '../identity/demoUser'
import type { DemoReply } from '../tenant/demo'
import { MAX_PAGE } from './api'
import type {
  AffectedResource,
  AnomalyAlert,
  AnomalyType,
  AuditRecord,
  BreachRegistration,
  BreachReport,
  FieldChange,
  IntegrityCheckpoint,
  IntegrityVerification,
  RecordKind,
} from './contract'

const reply = (status: number, body: unknown = null): DemoReply => ({ status, body })

const problem = (status: number, detail: string): DemoReply =>
  reply(status, { type: 'about:blank', title: status === 400 ? 'Solicitud inválida' : 'No encontrado', status, detail })

const HOUR = 3_600_000
const ZEROS = '0'.repeat(64)
const KEY_ID = 'audit-signing-2026-12'
/** Every this many records the service signs a checkpoint. */
const CHECKPOINT_EVERY = 20

const uuid = (prefix: string, n: number) => `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`
/** The people of the demonstration of identity-service: their ids are the ones of its users. */
const person = (n: number) => uuid('10000000', n)
const student = (n: number) => uuid('20000000', n)
const gradeId = (n: number) => uuid('30000000', n)
const recordId = (n: number) => uuid('40000000', n)
const INSTITUTION = uuid('00000000', 1)

/**
 * Not a cryptographic hash: eight rounds of FNV-1a, enough to have 64 hexadecimal characters that change
 * when anything of the record changes. The real service uses SHA-256 and Ed25519.
 */
export function simulatedHash(text: string): string {
  let out = ''
  for (let round = 0; round < 8; round++) {
    let hash = (0x811c9dc5 ^ Math.imul(round + 1, 0x9e3779b1)) >>> 0
    for (let index = 0; index < text.length; index++) {
      hash ^= text.charCodeAt(index)
      hash = Math.imul(hash, 0x01000193) >>> 0
    }
    out += hash.toString(16).padStart(8, '0')
  }
  return out
}

interface Seed {
  kind: RecordKind
  origin: 'REPORTED' | 'DERIVED'
  producer: string
  actor?: string
  resourceType: string
  resourceId: string
  purpose: string
  result?: 'ALLOWED' | 'DENIED'
  /** How long before the demonstration started. Minutes, so that a burst fits in an hour. */
  minutesAgo: number
  changes?: FieldChange[]
  details?: Record<string, unknown>
}

const access = (producer: string, actor: number, resourceType: string, resourceId: string, purpose: string, minutesAgo: number, result: 'ALLOWED' | 'DENIED' = 'ALLOWED'): Seed => ({
  kind: 'ACCESS',
  origin: 'REPORTED',
  producer,
  actor: person(actor),
  resourceType,
  resourceId,
  purpose,
  result,
  minutesAgo,
})

/** A change of a personal data: it carries the fingerprints of the values, never the values. */
const correction = (actor: number, grade: number, minutesAgo: number): Seed => ({
  kind: 'CHANGE',
  origin: 'REPORTED',
  producer: 'grading-service',
  actor: person(actor),
  resourceType: 'GRADE',
  resourceId: gradeId(grade),
  purpose: 'GRADE_CORRECTION',
  minutesAgo,
  changes: [{ field: 'score', beforeFingerprint: simulatedHash(`score-${grade}-before`), afterFingerprint: simulatedHash(`score-${grade}-after`) }],
})

/** What the demonstration says happened in the last two weeks, from the oldest to the newest. */
function seeds(): Seed[] {
  const day = 24 * 60
  const list: Seed[] = [
    // Records that audit-service derives from business events: they may carry values.
    {
      kind: 'CHANGE',
      origin: 'DERIVED',
      producer: 'tenant-service',
      resourceType: 'INSTITUTION_MODULE',
      resourceId: INSTITUTION,
      purpose: 'MODULE_ACTIVATION',
      minutesAgo: 14 * day,
      changes: [{ field: 'module.MOD-05', after: 'ACTIVE' }],
      details: { module: 'MOD-05' },
    },
    {
      kind: 'CHANGE',
      origin: 'DERIVED',
      producer: 'identity-service',
      actor: person(1),
      resourceType: 'USER_PERMISSIONS',
      resourceId: person(7),
      purpose: 'ROLE_CHANGE',
      minutesAgo: 13 * day,
      changes: [{ field: 'role', after: 'DEC' }],
      details: { personId: person(7), role: 'DEC' },
    },
    {
      kind: 'CHANGE',
      origin: 'DERIVED',
      producer: 'tenant-service',
      actor: person(1),
      resourceType: 'INSTITUTION_PARAMETER',
      resourceId: INSTITUTION,
      purpose: 'PARAMETER_CHANGE',
      minutesAgo: 12 * day,
      changes: [{ field: 'parameter.GRADING_PERIODS', before: '{"count": 3, "type": "TRIMESTRAL"}', after: '{"count": 4, "type": "BIMESTRAL"}' }],
      details: { parameter: 'GRADING_PERIODS', validFrom: '2027-09-01' },
    },
    {
      kind: 'CHANGE',
      origin: 'DERIVED',
      producer: 'identity-service',
      resourceType: 'USER_SESSIONS',
      resourceId: person(8),
      purpose: 'SESSION_REVOCATION',
      minutesAgo: 9 * day,
      changes: [{ field: 'sessions', after: 'REVOKED' }],
      details: { personId: person(8), revokedBefore: '2026-12-03T15:00:00Z' },
    },
    {
      kind: 'CHANGE',
      origin: 'DERIVED',
      producer: 'tenant-service',
      resourceType: 'INSTITUTION_MODULE',
      resourceId: INSTITUTION,
      purpose: 'MODULE_DEACTIVATION',
      minutesAgo: 6 * day,
      changes: [{ field: 'module.MOD-06', before: 'ACTIVE', after: 'INACTIVE' }],
      details: { module: 'MOD-06' },
    },
  ]
  // The teachers read the file, the grades and the attendance of their students, a few times a day.
  const readers = [5, 6, 7]
  for (let index = 0; index < 30; index++) {
    const reader = readers[index % readers.length]!
    const minutesAgo = 13 * day - index * 9 * 60 - (index % 4) * 17
    if (index % 3 === 0) list.push(access('people-service', reader, 'STUDENT', student(1 + (index % 9)), 'READ_PROFILE', minutesAgo))
    else if (index % 3 === 1) list.push(access('grading-service', reader, 'GRADE', gradeId(1 + (index % 7)), 'READ_GRADES', minutesAgo))
    else list.push(access('attendance-service', reader, 'ATTENDANCE', student(1 + (index % 9)), 'READ_ATTENDANCE', minutesAgo))
  }
  // Grade corrections, with the fingerprint of the old and the new note.
  list.push(correction(5, 2, 10 * day), correction(7, 5, 8 * day + 200), correction(5, 3, 5 * day), correction(6, 9, 3 * day + 90), correction(7, 1, 2 * day))
  // Someone tried to read what the role does not allow, and it was recorded too.
  list.push(
    access('people-service', 6, 'STUDENT', student(4), 'READ_PROFILE', 7 * day, 'DENIED'),
    access('grading-service', 6, 'GRADE', gradeId(4), 'READ_GRADES', 4 * day, 'DENIED'),
    access('people-service', 3, 'STUDENT', student(2), 'READ_PROFILE', 2 * day + 30, 'DENIED'),
  )
  // The administrator reads the log: every query is recorded as an access to it.
  for (let index = 0; index < 4; index++) list.push(access('audit-service', 1, 'AUDIT_LOG', INSTITUTION, 'READ_AUDIT_LOG', (11 - index * 3) * day))
  // A burst: one person opens 14 files in 40 minutes. It is what the alert of unusual volume says.
  for (let index = 0; index < BURST; index++) list.push(access('people-service', 3, 'STUDENT', student(1 + index), 'READ_PROFILE', 26 * 60 - index * 3))
  return list.sort((a, b) => b.minutesAgo - a.minutesAgo)
}

const BURST = 14

export interface AuditDemoOptions {
  /** The number of a record that "someone changed": the verification finds it. Without it the chain is intact. */
  tamperedAt?: number
}

/**
 * Development and tests only: answers like audit-service, with invented records that live in memory.
 * It keeps a chain of hashes, signs a checkpoint every 20 records, and records every query of the log
 * as the real service does. It returns null for a route of another service.
 */
export function createAuditDemo({ tamperedAt }: AuditDemoOptions = {}) {
  const start = Date.now()
  const records: AuditRecord[] = []
  const sequences = new Map<string, number>()

  /** The number that a reported record carries in the sequence of its producer. */
  function nextSequence(producer: string): number {
    let next = (sequences.get(producer) ?? 0) + 1
    // The producer lost two numbers: the detection of gaps has something to say.
    if (producer === 'people-service' && next === GAP_FROM) next += 2
    sequences.set(producer, next)
    return next
  }

  function append(seed: Seed, at = start - seed.minutesAgo * 60_000): AuditRecord {
    const number = records.length + 1
    const occurredAt = new Date(at).toISOString()
    const producerSequence = seed.origin === 'REPORTED' ? nextSequence(seed.producer) : undefined
    const previousHash = records.at(-1)?.hash ?? ZEROS
    const base = {
      id: recordId(number),
      number,
      kind: seed.kind,
      origin: seed.origin,
      producer: seed.producer,
      ...(producerSequence !== undefined && { producerSequence }),
      actorType: seed.actor ? ('USER' as const) : ('SYSTEM' as const),
      ...(seed.actor ? { actorId: seed.actor } : {}),
      resourceType: seed.resourceType,
      resourceId: seed.resourceId,
      purpose: seed.purpose,
      result: seed.result ?? ('ALLOWED' as const),
      occurredAt,
      recordedAt: new Date(at + 2_000).toISOString(),
      ...(seed.changes && { changes: seed.changes }),
      ...(seed.details && { details: seed.details }),
      schemaVersion: 1,
      previousHash,
    }
    const record: AuditRecord = { ...base, hash: simulatedHash(JSON.stringify(base)) }
    records.push(record)
    return record
  }

  for (const seed of seeds()) append(seed)
  const sealed = Math.floor(records.length / CHECKPOINT_EVERY) * CHECKPOINT_EVERY

  const checkpoints: IntegrityCheckpoint[] = []
  for (let covered = CHECKPOINT_EVERY; covered <= sealed; covered += CHECKPOINT_EVERY) {
    const last = records[covered - 1]!
    const previousCheckpointHash = checkpoints.at(-1)?.recordsHash ?? ZEROS
    const hash = simulatedHash(`${previousCheckpointHash}|${last.hash}`)
    checkpoints.push({
      id: uuid('50000000', checkpoints.length + 1),
      number: checkpoints.length + 1,
      fromRecordNumber: covered - CHECKPOINT_EVERY + 1,
      toRecordNumber: covered,
      recordsHash: last.hash,
      previousCheckpointHash,
      signedAt: new Date(Date.parse(last.recordedAt) + 60_000).toISOString(),
      keyId: KEY_ID,
      signature: btoa(hash),
    })
  }

  const alerts: AnomalyAlert[] = [
    {
      id: uuid('60000000', 1),
      type: 'UNUSUAL_ACCESS_VOLUME',
      // The burst ends 39 minutes after it starts, and the detection runs a minute later.
      detectedAt: new Date(start - (26 * 60 - 40) * 60_000).toISOString(),
      actorId: person(3),
      details: { count: BURST, windowMinutes: 40, threshold: 10 },
    },
    {
      id: uuid('60000000', 2),
      type: 'SEQUENCE_GAP',
      detectedAt: new Date(start - 13 * 24 * 60 * 60_000 + 3 * HOUR).toISOString(),
      producer: 'people-service',
      details: { missing: [GAP_FROM, GAP_FROM + 1], afterSequence: GAP_FROM - 1 },
    },
    {
      id: uuid('60000000', 3),
      type: 'SILENT_PRODUCER',
      detectedAt: new Date(start - 3 * HOUR).toISOString(),
      producer: 'attendance-service',
      details: { silentMinutes: 190, lastSeenAt: new Date(start - 190 * 60_000).toISOString() },
    },
    ...(tamperedAt !== undefined
      ? [
          {
            id: uuid('60000000', 4),
            type: 'INTEGRITY_FAILURE' as const,
            detectedAt: new Date(start - HOUR).toISOString(),
            details: { firstBrokenRecordNumber: tamperedAt },
          },
        ]
      : []),
  ]
  alerts.sort((a, b) => b.detectedAt.localeCompare(a.detectedAt))

  /** From the most recent to the oldest, after the cursor, as many as the limit. */
  function page<T>(items: T[], params: URLSearchParams, cursorOf: (item: T) => string) {
    const limitText = params.get('limit')
    const limit = limitText === null ? 50 : Number(limitText)
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE) return problem(400, 'El límite va de 1 a 200.')
    const cursor = params.get('cursor')
    let from = 0
    if (cursor !== null) {
      const at = items.findIndex((item) => cursorOf(item) === cursor)
      if (at < 0) return problem(400, 'El cursor no es válido.')
      from = at + 1
    }
    const slice = items.slice(from, from + limit)
    const more = from + limit < items.length
    return reply(200, { items: slice.map((item) => ({ ...item })), ...(more && { nextCursor: cursorOf(slice.at(-1)!) }) })
  }

  function listRecords(params: URLSearchParams): DemoReply {
    const kind = params.get('kind')
    if (kind !== null && kind !== 'ACCESS' && kind !== 'CHANGE') return problem(400, 'El tipo debe ser ACCESS o CHANGE.')
    const from = params.get('from')
    const to = params.get('to')
    if ((from !== null && Number.isNaN(Date.parse(from))) || (to !== null && Number.isNaN(Date.parse(to)))) return problem(400, 'La fecha no es válida.')
    // Every query is recorded as an access to the log before it is answered.
    append({ kind: 'ACCESS', origin: 'REPORTED', producer: 'audit-service', actor: DEMO_USER_ID, resourceType: 'AUDIT_LOG', resourceId: INSTITUTION, purpose: 'READ_AUDIT_LOG', minutesAgo: 0 }, Date.now())
    const wanted = (record: AuditRecord) => EXACT_FILTERS.every((field) => params.get(field) === null || record[field] === params.get(field))
    const since = from === null ? Number.NEGATIVE_INFINITY : Date.parse(from)
    const until = to === null ? Number.POSITIVE_INFINITY : Date.parse(to)
    const matches = records
      .filter((record) => wanted(record) && (kind === null || record.kind === kind))
      .filter((record) => Date.parse(record.occurredAt) >= since && Date.parse(record.occurredAt) < until)
      .reverse()
    return page(matches, params, (record) => `n:${record.number}`)
  }

  function verify(body: unknown): DemoReply {
    const asked = (body as { fromRecordNumber?: unknown } | null)?.fromRecordNumber
    const from = asked === undefined ? 1 : asked
    if (typeof from !== 'number' || !Number.isInteger(from) || from < 1 || from > records.length) return problem(400, 'El número de inicio no es válido.')
    const result: IntegrityVerification = {
      intact: tamperedAt === undefined || tamperedAt < from,
      checkedFrom: from,
      checkedTo: records.length,
      checkpointsChecked: checkpoints.filter((checkpoint) => checkpoint.toRecordNumber >= from).length,
    }
    if (!result.intact) {
      result.firstBrokenRecordNumber = tamperedAt!
      result.reason = 'RECORD_HASH_MISMATCH'
    }
    return reply(200, result)
  }

  function getRecord(id: string): DemoReply {
    const record = records.find((item) => item.id === id)
    return record ? reply(200, record) : problem(404, 'No hay un registro con ese identificador en esta institución.')
  }

  function listAlerts(params: URLSearchParams): DemoReply {
    const type = params.get('type') as AnomalyType | null
    if (type !== null && !ANOMALY_TYPES.includes(type)) return problem(400, 'El tipo de alerta no es válido.')
    return page(
      alerts.filter((alert) => type === null || alert.type === type),
      params,
      (alert) => `a:${alert.id}`,
    )
  }

  function accessReport(params: URLSearchParams): DemoReply {
    const resourceType = params.get('resourceType')
    const resourceId = params.get('resourceId')
    if (!resourceType || !resourceId || !UUID.test(resourceId)) return problem(400, 'El recurso no es válido.')
    const matches = records
      .filter((record) => record.kind === 'ACCESS' && record.resourceType === resourceType && record.resourceId === resourceId)
      .reverse()
      .map((record) => ({
        id: record.number,
        occurredAt: record.occurredAt,
        roles: rolesOf(record.actorId),
        purpose: record.purpose,
        result: record.result,
      }))
    // The query of the report is recorded too, as an access to the log.
    append({ kind: 'ACCESS', origin: 'REPORTED', producer: 'audit-service', actor: DEMO_USER_ID, resourceType: 'AUDIT_LOG', resourceId: INSTITUTION, purpose: 'READ_AUDIT_LOG', minutesAgo: 0 }, Date.now())
    const answer = page(matches, params, (access) => `r:${access.id}`)
    if (answer.status !== 200) return answer
    const found = answer.body as { items: { id?: number }[] }
    // The position in the log orders the pages; the report itself does not carry it.
    for (const item of found.items) delete item.id
    return answer
  }

  /** What was reached: the resources of the allowed records of the period, once each. */
  function reached({ from, to, actorId, resourceType }: BreachRegistration): AffectedResource[] {
    const found = new Map<string, AffectedResource>()
    for (const record of records) {
      const at = Date.parse(record.occurredAt)
      if (record.result !== 'ALLOWED' || at < Date.parse(from) || at >= Date.parse(to)) continue
      if (record.resourceType === 'AUDIT_LOG' || (actorId && record.actorId !== actorId)) continue
      if (resourceType && record.resourceType !== resourceType) continue
      found.set(`${record.resourceType}/${record.resourceId}`, { resourceType: record.resourceType, resourceId: record.resourceId })
    }
    return [...found.values()]
  }

  const breaches: BreachReport[] = []

  function keep(registration: BreachRegistration, at: number): BreachReport {
    const report: BreachReport = {
      breach: {
        ...registration,
        id: uuid('70000000', breaches.length + 1),
        registeredAt: new Date(at).toISOString(),
        registeredBy: DEMO_USER_ID,
        noticeDeadline: new Date(Date.parse(registration.knownAt) + 24 * HOUR).toISOString(),
      },
      affected: reached(registration),
    }
    breaches.unshift(report)
    return report
  }

  // One breach of the burst of the alert, learned a few hours ago: its deadline is still open.
  keep(
    {
      knownAt: new Date(start - 6 * HOUR).toISOString(),
      summary: 'Se abrieron muchas fichas desde una cuenta en menos de una hora.',
      from: new Date(start - 27 * HOUR).toISOString(),
      to: new Date(start - 25 * HOUR).toISOString(),
      actorId: person(3),
    },
    start - 5 * HOUR,
  )

  function register(body: unknown): DemoReply {
    const given = (body ?? {}) as Partial<BreachRegistration>
    const { knownAt, from, to } = given
    const summary = given.summary?.trim() ?? ''
    if (!knownAt || !from || !to || summary === '' || summary.length > 2000) return problem(400, 'Faltan datos de la brecha.')
    if (!(Date.parse(from) < Date.parse(to))) return problem(400, 'El periodo no es válido.')
    if (!(Date.parse(knownAt) <= Date.now())) return problem(400, 'La fecha en que se conoció no puede ser futura.')
    return reply(201, keep({ ...given, knownAt, from, to, summary }, Date.now()))
  }

  function getBreach(id: string): DemoReply {
    const report = breaches.find((item) => item.breach.id === id)
    return report ? reply(200, report) : problem(404, 'No existe esa brecha en esta institución.')
  }

  /** The routes that only read; null for a route of another service. */
  function read(pathname: string, params: URLSearchParams): DemoReply | null {
    if (pathname === '/v1/audit-records') return listRecords(params)
    if (pathname === '/v1/integrity-checkpoints') return page([...checkpoints].reverse(), params, (checkpoint) => `c:${checkpoint.number}`)
    if (pathname === '/v1/anomaly-alerts') return listAlerts(params)
    if (pathname === '/v1/access-reports') return accessReport(params)
    if (pathname === '/v1/breaches') return page(breaches.map((report) => report.breach), params, (breach) => `b:${breach.id}`)
    const [, kind, id] = /^\/v1\/(audit-records|breaches)\/([^/]+)$/.exec(pathname) ?? []
    if (!id) return null
    return kind === 'breaches' ? getBreach(decodeURIComponent(id)) : getRecord(decodeURIComponent(id))
  }

  return (method: string, path: string, body?: unknown): DemoReply | null => {
    const [pathname = '', search = ''] = path.split('?')
    if (method === 'POST' && pathname === '/v1/integrity-verifications') return verify(body)
    if (method === 'POST' && pathname === '/v1/breaches') return register(body)
    return method === 'GET' ? read(pathname, new URLSearchParams(search)) : null
  }
}

/** The roles of the people of the demonstration, as the service would rebuild them. */
const rolesOf = (actorId?: string) => {
  const number = Number(actorId?.slice(-12) ?? 0)
  if (number === 1) return ['ADM']
  if (number === 3) return ['AUT']
  return number >= 5 && number <= 7 ? ['DOC'] : []
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const EXACT_FILTERS = ['actorId', 'resourceType', 'resourceId', 'producer'] as const

const ANOMALY_TYPES: readonly AnomalyType[] = ['UNUSUAL_ACCESS_VOLUME', 'SEQUENCE_GAP', 'SILENT_PRODUCER', 'INTEGRITY_FAILURE']

/** The number that people-service skips in its sequence (and the one after it). */
const GAP_FROM = 7
