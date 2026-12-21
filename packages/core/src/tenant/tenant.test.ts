import { describe, expect, it } from 'vitest'
import { createApiClient } from '../api'
import { readHistory } from '../history'
import {
  archiveParameterVersion,
  changeParameter,
  getInstitution,
  getModuleSettings,
  getParameterHistory,
  INSTITUTION_HISTORY_PATH,
  listParameters,
  readParameterAt,
  moduleHistoryPath,
  readInstallation,
  setModuleEnabled,
  updateInstitution,
} from './api'
import { createTenantDemo } from './demo'
import { moduleName, tenantRejection } from './modules'
import { addDays, today } from './periods'

function demoApi() {
  const handle = createTenantDemo()
  return createApiClient('', async () => 'token', async (input, init) => {
    const answer = handle(init?.method ?? 'GET', String(input), init?.body ? JSON.parse(String(init.body)) : undefined)
    if (!answer) return new Response(null, { status: 404 })
    return new Response(JSON.stringify(answer.body), { status: answer.status })
  })
}

describe('tenant', () => {
  it('turns a contracted module on and off, and the installation follows', async () => {
    const api = demoApi()
    expect((await setModuleEnabled(api, 'MOD-02', true)).ok).toBe(true)
    expect((await readInstallation(api))?.activeModules).toContain('MOD-02')
    expect((await setModuleEnabled(api, 'MOD-02', false)).ok).toBe(true)
    expect((await readInstallation(api))?.activeModules).not.toContain('MOD-02')
  })

  it('rejects what the plan or the law does not allow', async () => {
    const api = demoApi()
    expect(await setModuleEnabled(api, 'MOD-07', true)).toMatchObject({ ok: false, failure: 'forbidden' })
    expect(await setModuleEnabled(api, 'MOD-99', true)).toMatchObject({ ok: false, failure: 'not-found' })
    expect(await setModuleEnabled(api, 'MOD-04', false)).toMatchObject({ body: { code: 'MANDATORY_MODULE' } })
    expect(await setModuleEnabled(api, 'MOD-09', true)).toMatchObject({ body: { code: 'NOT_ALLOWED_FOR_FUNDING' } })
  })

  it('keeps the AMIE once written and protects the funding of an institution that charges', async () => {
    const api = demoApi()
    expect((await updateInstitution(api, { amie: '17H00001', funding: 'PARTICULAR' })).ok).toBe(true)
    expect(await updateInstitution(api, { amie: '' })).toMatchObject({ failure: 'invalid' })
    expect(await updateInstitution(api, { name: ' ' })).toMatchObject({ failure: 'invalid' })
    expect(await updateInstitution(api, { funding: 'OTHER' as never })).toMatchObject({ failure: 'invalid' })
    expect((await setModuleEnabled(api, 'MOD-09', true)).ok).toBe(true)
    expect(await updateInstitution(api, { funding: 'FISCAL' })).toMatchObject({ body: { code: 'FUNDING_CONFLICTS_WITH_MODULE' } })
    expect((await getModuleSettings(api)).ok).toBe(true)
    // What was not sent does not change.
    expect(await getInstitution(api)).toMatchObject({ data: { amie: '17H00001', funding: 'PARTICULAR', name: 'Unidad Educativa de Prueba' } })
  })

  it('writes what changed in the institution in its history, the most recent first', async () => {
    const api = demoApi()
    const before = await readHistory(api, INSTITUTION_HISTORY_PATH)
    expect(before.ok && before.data.entries).toHaveLength(1)
    expect((await updateInstitution(api, { amie: '17H00001' })).ok).toBe(true)
    const after = await readHistory(api, INSTITUTION_HISTORY_PATH)
    expect(after.ok && after.data.entries[0]).toMatchObject({ action: 'INSTITUTION_UPDATED', changes: [{ field: 'amie', after: '17H00001' }] })
    // Saving the same data again writes nothing.
    expect((await updateInstitution(api, { amie: '17H00001' })).ok).toBe(true)
    const same = await readHistory(api, INSTITUTION_HISTORY_PATH)
    expect(same.ok && same.data.entries).toHaveLength(2)
  })

  it('writes in the history of a module who turned it on or off', async () => {
    const api = demoApi()
    const before = await readHistory(api, moduleHistoryPath('MOD-02'))
    expect(before.ok && before.data.entries).toEqual([])
    expect((await setModuleEnabled(api, 'MOD-02', true)).ok).toBe(true)
    const after = await readHistory(api, moduleHistoryPath('MOD-02'))
    expect(after.ok && after.data.entries[0]).toMatchObject({
      action: 'MODULE_UPDATED',
      authorName: 'María López',
      changes: [{ field: 'enabled', before: 'Desactivado', after: 'Activo' }],
    })
    expect((await api.send('GET', moduleHistoryPath('MOD-99'))).ok).toBe(false)
  })

  it('keeps a small logo, refuses what is not an image, and does not write the image in the history', async () => {
    const api = demoApi()
    const logo = 'data:image/png;base64,eA=='
    expect((await updateInstitution(api, { logo: 'data:text/html;base64,eA==' })).ok).toBe(false)
    const saved = await updateInstitution(api, { logo })
    expect(saved.ok && saved.data.logo).toBe(logo)
    const history = await readHistory(api, INSTITUTION_HISTORY_PATH)
    expect(history.ok && history.data.entries[0]).toMatchObject({ action: 'INSTITUTION_UPDATED', changes: [{ field: 'logo' }] })
    expect(history.ok && JSON.stringify(history.data.entries[0])).not.toContain('eA==')
  })

  it('registers the institution once, when its data are complete', async () => {
    const api = demoApi()
    const first = await getInstitution(api)
    expect(first).toMatchObject({ ok: true, data: { status: 'ACTIVE' } })
    expect(first.ok && first.data.registeredAt).toBeUndefined()
    const partial = await updateInstitution(api, { amie: '17H00001' })
    expect(partial.ok && partial.data.registeredAt).toBeUndefined()
    const complete = await updateInstitution(api, { district: '17D01' })
    const registeredAt = complete.ok ? complete.data.registeredAt : undefined
    expect(registeredAt).toBeDefined()
    const later = await updateInstitution(api, { amie: '17H00002', offerType: 'EXTRAORDINARIA' })
    expect(later.ok && later.data.registeredAt).toBe(registeredAt)
  })

  it('shows the periods that rule and adds versions that start in the future', async () => {
    const api = demoApi()
    const tomorrow = addDays(today(), 1)
    expect(await listParameters(api)).toMatchObject({
      ok: true,
      data: { parameters: [{ code: 'GRADING_PERIODS', current: { value: { count: 3, type: 'TRIMESTRAL' } }, scheduled: [] }] },
    })
    // A fiscal institution works with 3 periods, and it has to say its funding first.
    expect(await changeParameter(api, 'GRADING_PERIODS', { value: { count: 4, type: 'OTRO' }, validFrom: addDays(tomorrow, 30) })).toMatchObject({
      body: { code: 'PERIODS_MUST_BE_THREE' },
    })
    expect((await updateInstitution(api, { funding: 'PARTICULAR' })).ok).toBe(true)
    const added = await changeParameter(api, 'GRADING_PERIODS', {
      value: { count: 4, type: 'BIMESTRAL' },
      validFrom: tomorrow,
      supportingDocument: 'Resolución 12',
    })
    expect(added).toMatchObject({ ok: true, data: { validFrom: tomorrow, supportingDocument: 'Resolución 12' } })
    const list = await listParameters(api)
    expect(list.ok && list.data.parameters[0]?.scheduled).toHaveLength(1)
    // The current version now knows when it ends.
    expect(list.ok && list.data.parameters[0]?.current?.validUntil).toBe(addDays(tomorrow, -1))
  })

  it('says which version ruled on a day: today without a date, none before the first one', async () => {
    const api = demoApi()
    const later = addDays(today(), 30)
    expect((await updateInstitution(api, { funding: 'PARTICULAR' })).ok).toBe(true)
    expect((await changeParameter(api, 'GRADING_PERIODS', { value: { count: 4, type: 'BIMESTRAL' }, validFrom: later })).ok).toBe(true)
    expect(await readParameterAt(api, 'GRADING_PERIODS')).toMatchObject({ ok: true, data: { value: { count: 3 } } })
    expect(await readParameterAt(api, 'GRADING_PERIODS', later)).toMatchObject({ ok: true, data: { value: { count: 4 }, validFrom: later } })
    // The day before the new version still has the old one, which ends that day.
    expect(await readParameterAt(api, 'GRADING_PERIODS', addDays(later, -1))).toMatchObject({ data: { value: { count: 3 }, validUntil: addDays(later, -1) } })
    expect(await readParameterAt(api, 'GRADING_PERIODS', '2019-01-01')).toMatchObject({ failure: 'not-found' })
    expect(await readParameterAt(api, 'GRADING_PERIODS', 'soon')).toMatchObject({ failure: 'invalid' })
    expect(await readParameterAt(api, 'OTHER' as never)).toMatchObject({ failure: 'not-found' })
  })

  it('rejects the dates and the numbers that the service rejects', async () => {
    const api = demoApi()
    const change = (count: number, validFrom: string) => changeParameter(api, 'GRADING_PERIODS', { value: { count, type: 'TRIMESTRAL' }, validFrom })
    expect(await change(3, addDays(today(), -1))).toMatchObject({ body: { code: 'VALID_FROM_IN_THE_PAST' } })
    expect(await change(3, today())).toMatchObject({ body: { code: 'VALID_FROM_NOT_AFTER_TODAY' } })
    expect(await change(3, '2020-09-01')).toMatchObject({ body: { code: 'VALID_FROM_IN_THE_PAST' } })
    expect(await change(13, addDays(today(), 5))).toMatchObject({ failure: 'invalid' })
    expect(await change(3, 'soon')).toMatchObject({ failure: 'invalid' })
    expect(await changeParameter(api, 'OTHER' as never, { value: { count: 3, type: 'OTRO' }, validFrom: addDays(today(), 5) })).toMatchObject({ failure: 'not-found' })
    expect(await getParameterHistory(api, 'OTHER' as never)).toMatchObject({ failure: 'not-found' })
  })

  it('archives a scheduled version, so that a corrected one can start the same day', async () => {
    const api = demoApi()
    const start = addDays(today(), 40)
    expect((await updateInstitution(api, { funding: 'PARTICULAR' })).ok).toBe(true)
    const change = (count: number) => changeParameter(api, 'GRADING_PERIODS', { value: { count, type: 'OTRO' }, validFrom: start })
    expect((await change(5)).ok).toBe(true)
    expect(await change(6)).toMatchObject({ body: { code: 'VALID_FROM_NOT_AFTER_LATEST' } })
    expect(await archiveParameterVersion(api, 'GRADING_PERIODS', start)).toMatchObject({ ok: true, data: { archivedAt: expect.any(String) } })
    expect((await change(6)).ok).toBe(true)
    const list = await listParameters(api)
    expect(list.ok && list.data.parameters[0]?.scheduled.map((item) => item.value.count)).toEqual([6])
    const history = await getParameterHistory(api, 'GRADING_PERIODS')
    expect(history.ok && history.data.versions.map((item) => [item.value.count, !!item.archivedAt])).toEqual([
      [3, false],
      [5, true],
      [6, false],
    ])
    // What rules, what is archived and what does not exist cannot be archived.
    expect(await archiveParameterVersion(api, 'GRADING_PERIODS', '2020-09-01')).toMatchObject({ body: { code: 'VERSION_NOT_SCHEDULED' } })
    expect(await archiveParameterVersion(api, 'GRADING_PERIODS', addDays(start, 1))).toMatchObject({ failure: 'not-found' })
    expect(await archiveParameterVersion(api, 'OTHER' as never, start)).toMatchObject({ failure: 'not-found' })
    expect(await archiveParameterVersion(api, 'GRADING_PERIODS', 'soon')).toMatchObject({ failure: 'invalid' })
  })

  it('knows no installation when the answer fails or is something else', async () => {
    const answers = [new Response(null, { status: 503 }), new Response('{"other":1}', { status: 200 })]
    const api = createApiClient('', async () => 'token', async () => answers.shift()!)
    expect(await readInstallation(api)).toBeNull()
    expect(await readInstallation(api)).toBeNull()
    expect(createTenantDemo()('GET', '/v1/roles')).toBeNull()
  })

  it('says each rejection in words', () => {
    const codes = [
      'MISSING_DEPENDENCY',
      'REQUIRED_BY_ACTIVE_MODULE',
      'NOT_ALLOWED_FOR_FUNDING',
      'MANDATORY_MODULE',
      'FUNDING_CONFLICTS_WITH_MODULE',
      'CLASSIFICATION_CONFLICTS_WITH_PERIODS',
      'VALID_FROM_IN_THE_PAST',
      'VALID_FROM_NOT_AFTER_TODAY',
      'VALID_FROM_NOT_AFTER_LATEST',
      'FUNDING_NOT_REGISTERED',
      'PERIODS_MUST_BE_THREE',
      'PERIODS_OUT_OF_RANGE',
      'VERSION_NOT_SCHEDULED',
    ]
    for (const code of codes) {
      expect(tenantRejection({ code, modules: ['MOD-04'] })).not.toBe(tenantRejection(null))
    }
    expect(moduleName('MOD-04')).toBe('Asistencia')
    expect(moduleName('MOD-99')).toBe('MOD-99')
  })
})
