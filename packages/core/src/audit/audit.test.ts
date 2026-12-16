import { describe, expect, it } from 'vitest'
import { createApiClient } from '../api'
import { DEMO_USER_ID } from '../identity/demoUser'
import {
  listAnomalyAlerts,
  listAuditRecords,
  listBreaches,
  listIntegrityCheckpoints,
  readAccessReport,
  readAuditRecord,
  readBreach,
  registerBreach,
  verifyIntegrity,
  type AuditRecord,
  type RecordFilter,
} from './api'
import { createAuditDemo, simulatedHash, type AuditDemoOptions } from './demo'
import { anomalyText, fieldText, noticeText, purposeText, producerText, rolesText, shortId, verificationText } from './texts'

function demoApi(options: AuditDemoOptions = {}) {
  const handle = createAuditDemo(options)
  return createApiClient('', async () => 'token', async (input, init) => {
    const answer = handle(init?.method ?? 'GET', String(input), init?.body ? JSON.parse(String(init.body)) : undefined)
    if (!answer) return new Response(null, { status: 404 })
    return new Response(JSON.stringify(answer.body), { status: answer.status })
  })
}

/** Every page of a query, from the most recent record to the oldest. */
async function allRecords(api: ReturnType<typeof demoApi>, filter: RecordFilter = {}) {
  const items: AuditRecord[] = []
  let cursor: string | undefined
  do {
    const answer = await listAuditRecords(api, filter, cursor === undefined ? { limit: 25 } : { limit: 25, cursor })
    if (!answer.ok) throw new Error('the demo answers the query')
    items.push(...answer.data.items)
    cursor = answer.data.nextCursor
  } while (cursor)
  return items
}

describe('audit records', () => {
  it('lists the most recent first, with a cursor to go on and no repeats', async () => {
    const api = demoApi()
    const first = await listAuditRecords(api, {}, { limit: 10 })
    expect(first.ok && first.data.items).toHaveLength(10)
    expect(first.ok && first.data.nextCursor).toBeDefined()
    const items = await allRecords(api)
    const numbers = items.map((record) => record.number)
    expect(new Set(numbers).size).toBe(numbers.length)
    expect([...numbers].sort((a, b) => b - a)).toEqual(numbers)
    // The chain has no gaps: it goes from the last record down to 1.
    expect(numbers.at(-1)).toBe(1)
  })

  it('records every query as an access to the log, before it answers', async () => {
    const api = demoApi()
    const first = await listAuditRecords(api, {}, { limit: 1 })
    expect(first.ok && first.data.items[0]).toMatchObject({
      kind: 'ACCESS',
      producer: 'audit-service',
      resourceType: 'AUDIT_LOG',
      purpose: 'READ_AUDIT_LOG',
      actorId: DEMO_USER_ID,
    })
    const second = await listAuditRecords(api, {}, { limit: 1 })
    const numbers = [first, second].map((answer) => (answer.ok ? answer.data.items[0]!.number : 0))
    expect(numbers[1]).toBe(numbers[0]! + 1)
  })

  it('chains the records: each one carries the hash of the previous one', async () => {
    const items = (await allRecords(demoApi())).reverse()
    expect(items[0]!.previousHash).toBe('0'.repeat(64))
    for (const [index, record] of items.entries()) {
      expect(record.hash).toMatch(/^[0-9a-f]{64}$/)
      if (index > 0) expect(record.previousHash).toBe(items[index - 1]!.hash)
    }
  })

  it('filters by kind, producer, resource, actor and dates, all together', async () => {
    const api = demoApi()
    const changes = await allRecords(api, { kind: 'CHANGE' })
    expect(changes.length).toBeGreaterThan(0)
    expect(changes.every((record) => record.kind === 'CHANGE' && (record.changes?.length ?? 0) > 0)).toBe(true)
    const grading = await allRecords(api, { producer: 'grading-service', kind: 'CHANGE' })
    expect(grading.every((record) => record.producer === 'grading-service' && record.purpose === 'GRADE_CORRECTION')).toBe(true)
    const actor = grading[0]!.actorId!
    expect((await allRecords(api, { actorId: actor })).every((record) => record.actorId === actor)).toBe(true)
    const one = grading[0]!
    expect(await allRecords(api, { resourceType: one.resourceType, resourceId: one.resourceId })).toContainEqual(one)
    // From is inclusive and to is exclusive.
    const inRange = await allRecords(api, { from: one.occurredAt, to: one.occurredAt })
    expect(inRange).toEqual([])
    expect((await allRecords(api, { from: one.occurredAt })).map((record) => record.id)).toContain(one.id)
  })

  it('keeps no personal data in a change: a fingerprint of the note, not the note', async () => {
    const [correction] = await allRecords(demoApi(), { producer: 'grading-service', kind: 'CHANGE' })
    const [change] = correction!.changes!
    expect(change).toMatchObject({ field: 'score' })
    expect(change!.beforeFingerprint).toMatch(/^[0-9a-f]{64}$/)
    expect(change!.before).toBeUndefined()
    // What audit-service derives from the roles and the parameters may carry the values.
    const [derived] = await allRecords(demoApi(), { producer: 'identity-service', kind: 'CHANGE' })
    expect(derived!.origin).toBe('DERIVED')
    expect(derived!.producerSequence).toBeUndefined()
  })

  it('also keeps the attempts that were denied', async () => {
    const denied = (await allRecords(demoApi())).filter((record) => record.result === 'DENIED')
    expect(denied.length).toBeGreaterThan(0)
  })

  it('rejects what the service rejects', async () => {
    const api = demoApi()
    expect(await listAuditRecords(api, { kind: 'OTHER' as never })).toMatchObject({ failure: 'invalid' })
    expect(await listAuditRecords(api, {}, { limit: 0 })).toMatchObject({ failure: 'invalid' })
    expect(await listAuditRecords(api, {}, { limit: 201 })).toMatchObject({ failure: 'invalid' })
    expect(await listAuditRecords(api, {}, { cursor: 'x' })).toMatchObject({ failure: 'invalid' })
    expect(await listAuditRecords(api, { from: 'yesterday' })).toMatchObject({ failure: 'invalid' })
  })

  it('reads one record, and says when there is none', async () => {
    const api = demoApi()
    const [record] = await allRecords(api, { kind: 'CHANGE' })
    expect(await readAuditRecord(api, record!.id)).toMatchObject({ ok: true, data: { id: record!.id, hash: record!.hash } })
    expect(await readAuditRecord(api, '99999999-0000-4000-8000-000000000000')).toMatchObject({ failure: 'not-found' })
  })

  it('leaves a gap in the sequence of one producer, as the alert says', async () => {
    const people = (await allRecords(demoApi(), { producer: 'people-service' })).reverse()
    const sequences = people.map((record) => record.producerSequence!)
    expect(sequences).not.toContain(7)
    expect(sequences).not.toContain(8)
    expect(sequences).toContain(9)
  })
})

describe('integrity', () => {
  it('lists the signed checkpoints, the most recent first, each one linked to the previous', async () => {
    const api = demoApi()
    const answer = await listIntegrityCheckpoints(api)
    const items = answer.ok ? answer.data.items : []
    expect(items.map((checkpoint) => checkpoint.number)).toEqual([3, 2, 1])
    expect(items[2]).toMatchObject({ fromRecordNumber: 1, toRecordNumber: 20, previousCheckpointHash: '0'.repeat(64) })
    expect(items[0]!.previousCheckpointHash).toBe(items[1]!.recordsHash)
    expect(items.every((checkpoint) => checkpoint.keyId === 'audit-signing-2026-12' && checkpoint.signature.length > 0)).toBe(true)
    // The hash of a checkpoint is the one of the last record that it covers.
    const records = await allRecords(api)
    expect(items[0]!.recordsHash).toBe(records.find((record) => record.number === items[0]!.toRecordNumber)!.hash)
    const page = await listIntegrityCheckpoints(api, { limit: 2 })
    expect(page.ok && page.data.items).toHaveLength(2)
    expect(page.ok && page.data.nextCursor).toBeDefined()
  })

  it('verifies the chain: intact, and from a record that is asked', async () => {
    const api = demoApi()
    const all = await verifyIntegrity(api)
    expect(all).toMatchObject({ ok: true, data: { intact: true, checkedFrom: 1, checkpointsChecked: 3 } })
    const later = await verifyIntegrity(api, 45)
    expect(later).toMatchObject({ ok: true, data: { intact: true, checkedFrom: 45, checkpointsChecked: 1 } })
    expect(await verifyIntegrity(api, 100_000)).toMatchObject({ failure: 'invalid' })
  })

  it('finds the first record that someone changed, and not before it', async () => {
    const api = demoApi({ tamperedAt: 37 })
    const broken = await verifyIntegrity(api)
    expect(broken).toMatchObject({ ok: true, data: { intact: false, firstBrokenRecordNumber: 37, reason: 'RECORD_HASH_MISMATCH' } })
    expect(await verifyIntegrity(api, 38)).toMatchObject({ data: { intact: true } })
    const alerts = await listAnomalyAlerts(api, 'INTEGRITY_FAILURE')
    expect(alerts.ok && alerts.data.items).toHaveLength(1)
  })

  it('has a hash that changes with any character', () => {
    expect(simulatedHash('a')).toMatch(/^[0-9a-f]{64}$/)
    expect(simulatedHash('a')).not.toBe(simulatedHash('b'))
    expect(simulatedHash('a')).toBe(simulatedHash('a'))
  })
})

describe('alerts', () => {
  it('lists the alerts of the three detections, the most recent first, and filters by type', async () => {
    const api = demoApi()
    const answer = await listAnomalyAlerts(api)
    const items = answer.ok ? answer.data.items : []
    expect(items.map((alert) => alert.type).sort()).toEqual(['SEQUENCE_GAP', 'SILENT_PRODUCER', 'UNUSUAL_ACCESS_VOLUME'])
    const dates = items.map((alert) => alert.detectedAt)
    expect([...dates].sort().reverse()).toEqual(dates)
    const volume = await listAnomalyAlerts(api, 'UNUSUAL_ACCESS_VOLUME')
    expect(volume.ok && volume.data.items).toHaveLength(1)
    expect(await listAnomalyAlerts(api, 'OTHER' as never)).toMatchObject({ failure: 'invalid' })
  })

  it('has the burst that the alert of volume talks about', async () => {
    const api = demoApi()
    const alerts = await listAnomalyAlerts(api, 'UNUSUAL_ACCESS_VOLUME')
    const alert = alerts.ok ? alerts.data.items[0]! : null
    const reads = await allRecords(api, { actorId: alert!.actorId!, kind: 'ACCESS', resourceType: 'STUDENT' })
    expect(reads.filter((record) => record.result === 'ALLOWED')).toHaveLength(Number(alert!.details.count))
  })

  it('ignores a route that is not its own', () => {
    expect(createAuditDemo()('GET', '/v1/users')).toBeNull()
  })
})

describe('texts', () => {
  it('says what a record is in words, and shows a name that it does not know as it comes', () => {
    expect(purposeText('GRADE_CORRECTION')).toBe('Corregir una calificación')
    expect(purposeText('SOMETHING_NEW')).toBe('SOMETHING_NEW')
    expect(producerText('identity-service')).toBe('Identidad')
    expect(fieldText('module.MOD-05')).toBe('Módulo MOD-05')
    expect(shortId('12345678-aaaa')).toBe('12345678')
  })

  it('says each alert and each result of the verification', async () => {
    const answer = await listAnomalyAlerts(demoApi({ tamperedAt: 37 }))
    const texts = (answer.ok ? answer.data.items : []).map(anomalyText)
    expect(texts).toHaveLength(4)
    expect(texts.join(' ')).toContain('Vio 14 registros en 40 minutos; lo habitual es hasta 10.')
    expect(texts.join(' ')).toContain('faltan los números 7, 8')
    expect(verificationText({ intact: true, checkedFrom: 1, checkedTo: 61, checkpointsChecked: 3 })).toBe(
      'La cadena está intacta del registro 1 al 61, con 3 puntos de control comprobados.',
    )
    expect(verificationText({ intact: true, checkedFrom: 45, checkedTo: 61, checkpointsChecked: 1 })).toContain('con 1 punto de control comprobado.')
    expect(verificationText({ intact: false, checkedFrom: 1, checkedTo: 61, checkpointsChecked: 3, firstBrokenRecordNumber: 37, reason: 'RECORD_HASH_MISMATCH' })).toContain(
      'La cadena se rompe en el registro 37.',
    )
  })
})

const STUDENT = '20000000-0000-4000-8000-000000000001'

describe('access report', () => {
  it('says with which roles a resource was reached, and names nobody', async () => {
    const answer = await readAccessReport(demoApi(), 'STUDENT', STUDENT)
    if (!answer.ok) throw new Error('the demo answers the report')
    expect(answer.data.items.length).toBeGreaterThan(0)
    for (const access of answer.data.items) {
      expect(Object.keys(access).sort()).toEqual(['occurredAt', 'purpose', 'result', 'roles'])
    }
    expect(answer.data.items.some((access) => access.roles.includes('AUT'))).toBe(true)
  })

  it('pages the accesses and records the query of the report', async () => {
    const api = demoApi()
    const first = await readAccessReport(api, 'STUDENT', STUDENT, { limit: 1 })
    if (!first.ok || !first.data.nextCursor) throw new Error('there is more than one access')
    const next = await readAccessReport(api, 'STUDENT', STUDENT, { limit: 1, cursor: first.data.nextCursor })
    expect(next.ok && next.data.items).toHaveLength(1)
    const log = await listAuditRecords(api, { resourceType: 'AUDIT_LOG' }, { limit: 200 })
    expect(log.ok && log.data.items.length).toBeGreaterThan(4)
  })

  it('refuses a resource that is not an identifier', async () => {
    const answer = await readAccessReport(demoApi(), 'STUDENT', 'nobody')
    expect(!answer.ok && answer.failure).toBe('invalid')
  })
})

describe('breaches', () => {
  const period = () => ({
    knownAt: new Date(Date.now() - 3_600_000).toISOString(),
    summary: 'Una sesión quedó abierta en un equipo compartido.',
    from: new Date(Date.now() - 30 * 86_400_000).toISOString(),
    to: new Date().toISOString(),
  })

  it('registers one, works out what it reached and gives 24 hours to notify', async () => {
    const api = demoApi()
    const body = { ...period(), resourceType: 'STUDENT' }
    const answer = await registerBreach(api, body)
    if (!answer.ok) throw new Error('the demo registers the breach')
    const { breach, affected } = answer.data
    expect(Date.parse(breach.noticeDeadline) - Date.parse(breach.knownAt)).toBe(24 * 3_600_000)
    expect(affected.length).toBeGreaterThan(0)
    expect(new Set(affected.map((item) => item.resourceId)).size).toBe(affected.length)
    expect(affected.every((item) => item.resourceType === 'STUDENT')).toBe(true)

    const listed = await listBreaches(api)
    expect(listed.ok && listed.data.items[0]?.id).toBe(breach.id)
    const read = await readBreach(api, breach.id)
    expect(read.ok && read.data.affected).toEqual(affected)
  })

  it('refuses a period that ends before it starts and a moment that has not come', async () => {
    const api = demoApi()
    const backwards = await registerBreach(api, { ...period(), from: period().to, to: period().from })
    const future = await registerBreach(api, { ...period(), knownAt: new Date(Date.now() + 86_400_000).toISOString() })
    expect([backwards.ok, future.ok]).toEqual([false, false])
  })

  it('does not find a breach that does not exist', async () => {
    const answer = await readBreach(demoApi(), '70000000-0000-4000-8000-000000000999')
    expect(!answer.ok && answer.failure).toBe('not-found')
  })

  it('says in words the roles and the time left to notify', () => {
    expect(rolesText([])).toBe('Sin rol registrado')
    expect(rolesText(['DOC', 'CUSTOM:x'])).toBe('Docente, Rol personalizado')
    const now = Date.parse('2026-12-14T12:00:00Z')
    expect(noticeText('2026-12-14T11:00:00Z', now)).toBe('El plazo de 24 horas para avisar ya venció.')
    expect(noticeText('2026-12-14T12:30:00Z', now)).toBe('Quedan 30 min para avisar a los afectados.')
    expect(noticeText('2026-12-15T06:00:00Z', now)).toBe('Quedan 18 h para avisar a los afectados.')
  })
})
