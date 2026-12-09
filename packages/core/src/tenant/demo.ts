import type { Institution, ModuleSetting } from './contract'

export interface DemoReply {
  status: number
  body: unknown
}

const MANDATORY = ['MOD-01', 'MOD-03', 'MOD-04', 'MOD-14']
const CONTRACTED = [...MANDATORY, 'MOD-02', 'MOD-05', 'MOD-06', 'MOD-08', 'MOD-09', 'MOD-15']
const CODES = ['MOD-01', 'MOD-02', 'MOD-03', 'MOD-04', 'MOD-05', 'MOD-06', 'MOD-07', 'MOD-08', 'MOD-09', 'MOD-11', 'MOD-14', 'MOD-15']
const REQUIRES: Record<string, string[]> = { 'MOD-07': ['MOD-04'], 'MOD-15': ['MOD-01', 'MOD-03', 'MOD-14'] }
const MAY_CHARGE = ['PARTICULAR', 'FISCOMISIONAL']

const reply = (status: number, body: unknown = null): DemoReply => ({ status, body })

/**
 * Development and tests only: answers like the proposal of tenant-service, with invented data that
 * lives in memory. It returns null for a route of another service.
 */
export function createTenantDemo() {
  let institution: Institution = {
    name: 'Unidad Educativa de Prueba',
    amie: null,
    funding: 'FISCAL',
    regime: 'SIERRA_AMAZONIA',
    district: null,
    area: 'URBANA',
  }
  const enabled = new Set([...MANDATORY, 'MOD-05'])

  const setting = (code: string): ModuleSetting => ({
    code,
    contracted: CONTRACTED.includes(code),
    enabled: enabled.has(code),
    mandatory: MANDATORY.includes(code),
    requires: REQUIRES[code] ?? [],
  })

  function change(code: string, on: boolean): DemoReply {
    if (!CODES.includes(code)) return reply(404)
    const current = setting(code)
    if (!current.contracted) return reply(403)
    if (current.mandatory) return reply(409, { code: 'MANDATORY_MODULE' })
    if (on) {
      const missing = current.requires.filter((item) => !enabled.has(item))
      if (missing.length > 0) return reply(409, { code: 'MISSING_DEPENDENCY', modules: missing })
      if (code === 'MOD-09' && !MAY_CHARGE.includes(institution.funding ?? '')) {
        return reply(409, { code: 'NOT_ALLOWED_FOR_FUNDING' })
      }
      enabled.add(code)
    } else {
      enabled.delete(code)
    }
    return reply(200, setting(code))
  }

  function update(next: Institution): DemoReply {
    if (!next.name?.trim()) return reply(400)
    if (institution.amie && !next.amie) return reply(409, { code: 'AMIE_REQUIRED' })
    if (enabled.has('MOD-09') && !MAY_CHARGE.includes(next.funding ?? '')) {
      return reply(409, { code: 'FUNDING_CONFLICTS_WITH_MODULE' })
    }
    institution = { ...next }
    return reply(200, institution)
  }

  return (method: string, path: string, body?: unknown): DemoReply | null => {
    if (path === '/v1/modules' && method === 'GET') {
      return reply(200, { institutionName: institution.name, activeModules: [...enabled].sort() })
    }
    if (path === '/v1/module-settings' && method === 'GET') return reply(200, { modules: CODES.map(setting) })
    const module = /^\/v1\/modules\/([^/]+)$/.exec(path)
    if (module && method === 'PUT') return change(module[1]!, (body as { enabled?: unknown } | null)?.enabled === true)
    if (path === '/v1/institution' && method === 'GET') return reply(200, institution)
    if (path === '/v1/institution' && method === 'PATCH') return update(body as Institution)
    return null
  }
}
