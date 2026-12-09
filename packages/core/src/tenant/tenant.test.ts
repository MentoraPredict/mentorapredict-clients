import { describe, expect, it } from 'vitest'
import { createApiClient } from '../api'
import { getInstitution, getModuleSettings, readInstallation, setModuleEnabled, updateInstitution } from './api'
import { createTenantDemo } from './demo'
import { moduleName, tenantRejection } from './modules'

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
    const read = await getInstitution(api)
    if (!read.ok) throw new Error('No institution')
    const saved = { ...read.data, amie: '17H00001', funding: 'PARTICULAR' as const }
    expect((await updateInstitution(api, saved)).ok).toBe(true)
    expect(await updateInstitution(api, { ...saved, amie: null })).toMatchObject({ body: { code: 'AMIE_REQUIRED' } })
    expect(await updateInstitution(api, { ...saved, name: ' ' })).toMatchObject({ failure: 'invalid' })
    expect((await setModuleEnabled(api, 'MOD-09', true)).ok).toBe(true)
    expect(await updateInstitution(api, { ...saved, funding: 'FISCAL' })).toMatchObject({ body: { code: 'FUNDING_CONFLICTS_WITH_MODULE' } })
    expect((await getModuleSettings(api)).ok).toBe(true)
  })

  it('knows no installation when the answer fails or is something else', async () => {
    const answers = [new Response(null, { status: 503 }), new Response('{"other":1}', { status: 200 })]
    const api = createApiClient('', async () => 'token', async () => answers.shift()!)
    expect(await readInstallation(api)).toBeNull()
    expect(await readInstallation(api)).toBeNull()
    expect(createTenantDemo()('GET', '/v1/roles')).toBeNull()
  })

  it('says each rejection in words', () => {
    for (const code of ['MISSING_DEPENDENCY', 'REQUIRED_BY_ACTIVE_MODULE', 'NOT_ALLOWED_FOR_FUNDING', 'MANDATORY_MODULE', 'AMIE_IN_USE', 'AMIE_REQUIRED', 'FUNDING_CONFLICTS_WITH_MODULE']) {
      expect(tenantRejection({ code, modules: ['MOD-04'] })).not.toBe(tenantRejection(null))
    }
    expect(moduleName('MOD-04')).toBe('Asistencia')
    expect(moduleName('MOD-99')).toBe('MOD-99')
  })
})
