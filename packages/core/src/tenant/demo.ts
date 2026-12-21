import { MAX_ENTRIES, MAX_NOTE, type HistoryChange, type HistoryEntry } from '../history'
import { DEMO_USER_ID } from '../identity/demoUser'
import { isPictureSource } from '../identity/picture'
import type { Institution, InstitutionCorrection, ModuleSetting, ParameterVersion } from './contract'
import { addDays, isOrdinaryFiscal, periodsIssue, today } from './periods'
import { missingForRegistration } from './registration'

export interface DemoReply {
  status: number
  body: unknown
}

const MANDATORY = ['MOD-01', 'MOD-03', 'MOD-04', 'MOD-14']
const CONTRACTED = [...MANDATORY, 'MOD-02', 'MOD-05', 'MOD-06', 'MOD-08', 'MOD-09', 'MOD-15']
const CODES = ['MOD-01', 'MOD-02', 'MOD-03', 'MOD-04', 'MOD-05', 'MOD-06', 'MOD-07', 'MOD-08', 'MOD-09', 'MOD-11', 'MOD-14', 'MOD-15']
const REQUIRES: Record<string, string[]> = { 'MOD-07': ['MOD-04'], 'MOD-15': ['MOD-01', 'MOD-03', 'MOD-14'] }
const MAY_CHARGE = ['PARTICULAR', 'FISCOMISIONAL']

const FUNDINGS = ['FISCAL', 'FISCOMISIONAL', 'MUNICIPAL', 'PARTICULAR']
const REGIMES = ['SIERRA_AMAZONIA', 'COSTA_GALAPAGOS']
const MODELS = ['HISPANA', 'INTERCULTURAL_BILINGUE']
const OFFERS = ['ORDINARIA', 'EXTRAORDINARIA']
const AREAS = ['URBANA', 'RURAL']
const PERIOD_TYPES = ['BIMESTRAL', 'TRIMESTRAL', 'QUIMESTRAL', 'OTRO']
const DAY = /^\d{4}-\d{2}-\d{2}$/

const AUTHOR = { authorId: DEMO_USER_ID, authorName: 'María López' }
const FIELDS = ['name', 'amie', 'funding', 'regime', 'educationModel', 'offerType', 'district', 'area', 'logo'] as const

const reply = (status: number, body: unknown = null): DemoReply => ({ status, body })

const isText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max

const isOneOf = (value: unknown, options: readonly string[]) => typeof value === 'string' && options.includes(value)

/** A correction is valid when every field it brings is: the others do not change. */
function validCorrection(body: InstitutionCorrection): boolean {
  const fields = body as Record<string, unknown>
  const checks: [string, (value: unknown) => boolean][] = [
    ['name', (value) => isText(value, 200)],
    ['amie', (value) => isText(value, 20)],
    ['district', (value) => isText(value, 40)],
    ['funding', (value) => isOneOf(value, FUNDINGS)],
    ['regime', (value) => isOneOf(value, REGIMES)],
    ['educationModel', (value) => isOneOf(value, MODELS)],
    ['offerType', (value) => isOneOf(value, OFFERS)],
    ['area', (value) => isOneOf(value, AREAS)],
    ['logo', (value) => value === '' || (typeof value === 'string' && isPictureSource(value))],
  ]
  return checks.every(([field, valid]) => !(field in fields) || valid(fields[field]))
}

function validChange(body: unknown): body is { value: { count: number; type: string }; validFrom: string; supportingDocument?: string } {
  const { value, validFrom, supportingDocument } = (body ?? {}) as Record<string, unknown>
  const { count, type } = (value ?? {}) as Record<string, unknown>
  return (
    Number.isInteger(count) &&
    (count as number) >= 1 &&
    (count as number) <= 12 &&
    isOneOf(type, PERIOD_TYPES) &&
    typeof validFrom === 'string' &&
    DAY.test(validFrom) &&
    (supportingDocument === undefined || isText(supportingDocument, 200))
  )
}

/**
 * Development and tests only: answers like tenant-service, with invented data that lives in memory.
 * It returns null for a route of another service.
 */
export function createTenantDemo() {
  let institution: Institution = {
    id: '0b6f3c1e-5c3a-4a5e-9a52-3f0c6f5b7d10',
    name: 'Unidad Educativa de Prueba',
    funding: 'FISCAL',
    regime: 'SIERRA_AMAZONIA',
    area: 'URBANA',
    status: 'ACTIVE',
  }
  const enabled = new Set([...MANDATORY, 'MOD-05'])
  /** The history of each module: when it was turned on or off, and the notes. The most recent first. */
  const moduleLogs = new Map<string, HistoryEntry[]>(CODES.map((code) => [code, []]))
  moduleLogs.get('MOD-05')!.push({
    id: 'h1',
    at: new Date(Date.now() - 15 * 86_400_000).toISOString(),
    ...AUTHOR,
    action: 'MODULE_UPDATED',
    changes: [{ field: 'enabled', before: 'Desactivado', after: 'Activo' }],
  })
  // The most recent entry first, as the server sends them.
  const log: HistoryEntry[] = [
    {
      id: 'h1',
      at: new Date(Date.now() - 20 * 86_400_000).toISOString(),
      ...AUTHOR,
      action: 'INSTITUTION_UPDATED',
      changes: [{ field: 'name', before: 'Unidad Educativa Prueba', after: 'Unidad Educativa de Prueba' }],
    },
  ]
  // What the installation leaves: a fiscal institution works with 3 periods.
  const versions: ParameterVersion[] = [
    {
      code: 'GRADING_PERIODS',
      value: { count: 3, type: 'TRIMESTRAL' },
      validFrom: '2020-09-01',
      createdAt: '2020-09-01T12:00:00Z',
    },
  ]

  const setting = (code: string): ModuleSetting => ({
    code,
    contracted: CONTRACTED.includes(code),
    enabled: enabled.has(code),
    mandatory: MANDATORY.includes(code),
    requires: REQUIRES[code] ?? [],
  })

  /** Why a module cannot be turned on, or null when it can. */
  function refusal(code: string): DemoReply | null {
    const missing = setting(code).requires.filter((item) => !enabled.has(item))
    if (missing.length > 0) return reply(409, { code: 'MISSING_DEPENDENCY', modules: missing })
    if (code === 'MOD-09' && !MAY_CHARGE.includes(institution.funding ?? '')) {
      return reply(409, { code: 'NOT_ALLOWED_FOR_FUNDING' })
    }
    return null
  }

  function recordSwitch(code: string, on: boolean) {
    const entries = moduleLogs.get(code)!
    entries.unshift({
      id: `h${entries.length + 1}`,
      at: new Date().toISOString(),
      ...AUTHOR,
      action: 'MODULE_UPDATED',
      changes: [{ field: 'enabled', before: on ? 'Desactivado' : 'Activo', after: on ? 'Activo' : 'Desactivado' }],
    })
  }

  function change(code: string, on: boolean): DemoReply {
    if (!CODES.includes(code)) return reply(404)
    const current = setting(code)
    if (!current.contracted) return reply(403)
    if (current.mandatory) return reply(409, { code: 'MANDATORY_MODULE' })
    const refused = on ? refusal(code) : null
    if (refused) return refused
    if (on) enabled.add(code)
    else enabled.delete(code)
    recordSwitch(code, on)
    return reply(200, setting(code))
  }

  /** The versions that count, from the oldest to the newest. */
  const active = () => versions.filter((item) => !item.archivedAt).sort((a, b) => a.validFrom.localeCompare(b.validFrom))

  /** An active version knows until when it rules: the day before the next one. */
  function shown(version: ParameterVersion, history: boolean): ParameterVersion {
    const { archivedAt, archivedBy, ...rest } = version
    if (archivedAt) return history ? { ...rest, archivedAt, ...(archivedBy && { archivedBy }) } : rest
    const next = active().find((item) => item.validFrom > version.validFrom)
    return next ? { ...rest, validUntil: addDays(next.validFrom, -1) } : rest
  }

  const currentCount = () => {
    const day = today()
    return active().filter((item) => item.validFrom <= day).at(-1)?.value.count
  }

  /** What a correction would break, or null when it can be applied. */
  function conflict(next: Institution): DemoReply | null {
    if (enabled.has('MOD-09') && !MAY_CHARGE.includes(next.funding ?? '')) {
      return reply(409, { code: 'FUNDING_CONFLICTS_WITH_MODULE' })
    }
    // The periods that rule today are the ones that count: the scheduled ones do not.
    if (isOrdinaryFiscal(next) && !isOrdinaryFiscal(institution) && currentCount() !== 3) {
      return reply(409, { code: 'CLASSIFICATION_CONFLICTS_WITH_PERIODS' })
    }
    return null
  }

  // An image is not written in the history: it only says that the logo changed.
  const changesTo = (next: Institution): HistoryChange[] =>
    FIELDS.filter((field) => (institution[field] ?? '') !== (next[field] ?? '')).map((field) => ({
      field,
      ...(field !== 'logo' && institution[field] ? { before: institution[field] } : {}),
      ...(field !== 'logo' && next[field] ? { after: next[field] } : {}),
    }))

  function update(body: InstitutionCorrection): DemoReply {
    if (!validCorrection(body)) return reply(400)
    const defined = Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined))
    const next: Institution = { ...institution, ...defined }
    if (next.logo === '') delete next.logo
    const refused = conflict(next)
    if (refused) return refused
    const changes = changesTo(next)
    if (changes.length > 0) log.unshift({ id: `h${log.length + 1}`, at: new Date().toISOString(), ...AUTHOR, action: 'INSTITUTION_UPDATED', changes })
    // The first correction that leaves the data complete registers the institution, only once.
    institution = missingForRegistration(next).length === 0 && !next.registeredAt ? { ...next, registeredAt: new Date().toISOString() } : next
    return reply(200, institution)
  }

  /** A note of a person: it changes nothing, it only stays in the history. */
  function addNote(entries: HistoryEntry[], body: unknown): DemoReply {
    const note = (body as { note?: unknown } | null)?.note
    const text = typeof note === 'string' ? note.trim() : ''
    if (!text || text.length > MAX_NOTE) return reply(400)
    entries.unshift({ id: `h${entries.length + 1}`, at: new Date().toISOString(), ...AUTHOR, changes: [], note: text })
    return reply(201)
  }

  function changeParameter(code: string, body: unknown): DemoReply {
    if (code !== 'GRADING_PERIODS') return reply(404)
    if (!validChange(body)) return reply(400)
    const day = today()
    if (body.validFrom < day) return reply(409, { code: 'VALID_FROM_IN_THE_PAST' })
    if (body.validFrom === day) return reply(409, { code: 'VALID_FROM_NOT_AFTER_TODAY' })
    const latest = active().at(-1)
    if (latest && body.validFrom <= latest.validFrom) return reply(409, { code: 'VALID_FROM_NOT_AFTER_LATEST' })
    const issue = periodsIssue(body.value.count, institution)
    if (issue) return reply(409, { code: issue })
    const version = {
      code: 'GRADING_PERIODS',
      value: body.value,
      validFrom: body.validFrom,
      createdAt: new Date().toISOString(),
      ...(body.supportingDocument && { supportingDocument: body.supportingDocument }),
    } as ParameterVersion
    versions.push(version)
    return reply(200, shown(version, false))
  }

  /** The version that ruled on a day: the latest one that started on or before it. */
  function readAt(code: string, at: string | null): DemoReply {
    if (code !== 'GRADING_PERIODS') return reply(404)
    if (at !== null && !DAY.test(at)) return reply(400)
    const day = at ?? today()
    const version = active().filter((item) => item.validFrom <= day).at(-1)
    return version ? reply(200, shown(version, false)) : reply(404)
  }

  function archive(code: string, validFrom: string): DemoReply {
    if (code !== 'GRADING_PERIODS') return reply(404)
    if (!DAY.test(validFrom)) return reply(400)
    const version = active().find((item) => item.validFrom === validFrom)
    if (!version) return reply(404)
    if (version.validFrom <= today()) return reply(409, { code: 'VERSION_NOT_SCHEDULED' })
    version.archivedAt = new Date().toISOString()
    return reply(200, shown(version, true))
  }

  function parameters(): DemoReply {
    const day = today()
    const current = active().filter((item) => item.validFrom <= day).at(-1)
    return reply(200, {
      parameters: [
        {
          code: 'GRADING_PERIODS',
          ...(current && { current: shown(current, false) }),
          scheduled: active()
            .filter((item) => item.validFrom > day)
            .map((item) => shown(item, false)),
        },
      ],
    })
  }

  /** Reading a history and writing a note in it. */
  function historyRoute(entries: HistoryEntry[] | undefined, method: string, body: unknown): DemoReply | null {
    if (!entries) return reply(404)
    if (method === 'GET') return reply(200, { entries: entries.slice(0, MAX_ENTRIES).map((entry) => ({ ...entry })) })
    return method === 'POST' ? addNote(entries, body) : null
  }

  function moduleRoutes(method: string, path: string, body: unknown): DemoReply | null {
    if (path === '/v1/modules' && method === 'GET') {
      const activeModules = [...enabled].sort((a, b) => a.localeCompare(b))
      return reply(200, { institutionName: institution.name, activeModules })
    }
    if (path === '/v1/module-settings' && method === 'GET') return reply(200, { modules: CODES.map(setting) })
    const moduleHistory = /^\/v1\/modules\/([^/]+)\/history$/.exec(path)
    if (moduleHistory) return historyRoute(moduleLogs.get(decodeURIComponent(moduleHistory[1]!)), method, body)
    const module = /^\/v1\/modules\/([^/]+)$/.exec(path)
    if (module && method === 'PUT') return change(module[1]!, (body as { enabled?: unknown } | null)?.enabled === true)
    return null
  }

  function institutionRoutes(method: string, path: string, body: unknown): DemoReply | null {
    if (path === '/v1/institution' && method === 'GET') return reply(200, institution)
    if (path === '/v1/institution' && method === 'PATCH') return update((body ?? {}) as InstitutionCorrection)
    return path === '/v1/institution/history' ? historyRoute(log, method, body) : null
  }

  function versionsOf(code: string): DemoReply {
    if (code !== 'GRADING_PERIODS') return reply(404)
    const sorted = [...versions].sort((a, b) => a.validFrom.localeCompare(b.validFrom) || a.createdAt.localeCompare(b.createdAt))
    return reply(200, { code, versions: sorted.map((item) => shown(item, true)) })
  }

  function parameterReads(path: string): DemoReply | null {
    if (path === '/v1/parameters') return parameters()
    const history = /^\/v1\/parameters\/([^/]+)\/history$/.exec(path)
    if (history) return versionsOf(history[1]!)
    const parameterAt = /^\/v1\/parameters\/([^/?]+)(?:\?(.*))?$/.exec(path)
    return parameterAt ? readAt(parameterAt[1]!, new URLSearchParams(parameterAt[2]).get('at')) : null
  }

  function parameterWrites(method: string, path: string, body: unknown): DemoReply | null {
    const parameter = /^\/v1\/parameters\/([^/?]+)$/.exec(path)
    if (parameter && method === 'PUT') return changeParameter(parameter[1]!, body)
    const archived = /^\/v1\/parameters\/([^/]+)\/versions\/([^/]+)\/archive$/.exec(path)
    return archived && method === 'POST' ? archive(archived[1]!, archived[2]!) : null
  }

  const parameterRoutes = (method: string, path: string, body: unknown) =>
    method === 'GET' ? parameterReads(path) : parameterWrites(method, path, body)

  return (method: string, path: string, body?: unknown): DemoReply | null =>
    moduleRoutes(method, path, body) ?? institutionRoutes(method, path, body) ?? parameterRoutes(method, path, body)
}
