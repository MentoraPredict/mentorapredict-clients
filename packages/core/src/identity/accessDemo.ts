import { MAX_ENTRIES, MAX_NOTE, type HistoryChange, type HistoryEntry } from '../history'
import type { DemoReply } from '../tenant/demo'
import { withoutTrailingSlashes } from '../text'
import type { AccessProvider, AccessProviderKind, KeycloakConfiguration, KeycloakConfigurationChange } from './api'

const reply = (status: number, body: unknown = {}): DemoReply => ({ status, body })

const KINDS: readonly AccessProviderKind[] = ['LOCAL', 'KEYCLOAK', 'OIDC', 'SAML', 'ACTIVE_DIRECTORY']
const MAX_PROVIDERS = 20
const MAX_NAME = 80
/** How many accounts the demo says would stop working if the realm changes. */
const ACCOUNTS_AT_RISK = 12
const AUTHOR = { authorId: 'demo-person', authorName: 'María López' }

/** The connection with Keycloak, one for the institution: what was saved, if anything, and its history. */
interface Connection {
  saved: KeycloakConfiguration | null
  log: HistoryEntry[]
}

/** What the system was installed with: "Volver a la configuración original" goes back to this. */
const INSTALLED: KeycloakConfiguration = {
  baseUrl: 'http://keycloak:8080',
  publicUrl: 'http://localhost:8180',
  realm: 'mentora',
  clientId: 'identity-service',
}

const idOf = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const provider = (n: number, kind: AccessProviderKind, name: string, enabled: boolean, available: boolean): AccessProvider => ({
  id: idOf(n),
  kind,
  name,
  enabled,
  available,
})

const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()
const url = /^https?:\/\/[^\s/?#]+/i
const host = (address: string) => /^https?:\/\/([^\s/?#:]+)/i.exec(address)?.[1]?.toLowerCase() ?? ''

/**
 * Development and tests only: answers like identity-service for the access methods of an institution (the
 * providers, the history of each one, and the one connection with Keycloak), with invented data
 * that lives in memory. It returns null for any other route.
 *
 * Rules to see the failures of the screens: a provider that is not available cannot be turned on, the last
 * active one cannot be turned off, and in a connection with Keycloak the host `169.254.169.254` is not
 * allowed, an address with "caido" is unreachable, the realm `no-existe` does not exist and the secret
 * `incorrecto` is rejected. Changing the realm asks first, because some accounts would stop working.
 * The connection starts saved.
 */
export function createAccessDemo() {
  let providers: AccessProvider[] = [
    provider(1, 'LOCAL', 'Cuentas locales', true, true),
    provider(2, 'KEYCLOAK', 'Keycloak de la institución', true, true),
    provider(3, 'KEYCLOAK', 'Keycloak de respaldo', false, true),
    provider(4, 'OIDC', 'Microsoft Entra ID', false, false),
    provider(5, 'ACTIVE_DIRECTORY', 'Active Directory del colegio', false, false),
  ]
  let nextProvider = 6
  // The most recent entry first, as the server sends them.
  const keycloakLog: HistoryEntry[] = [
    { id: 'h3', at: ago(2), ...AUTHOR, changes: [], note: 'Se probó el ingreso con la cuenta de la rectora: sin novedades.' },
    {
      id: 'h2',
      at: ago(9),
      ...AUTHOR,
      action: 'KEYCLOAK_SAVED',
      changes: [{ field: 'realm', before: 'ue-prueba-2025', after: 'ue-prueba' }, { field: 'secret' }],
    },
    {
      id: 'h1',
      at: ago(30),
      ...AUTHOR,
      action: 'KEYCLOAK_SAVED',
      changes: [{ field: 'publicUrl', before: 'http://localhost:8180', after: 'https://acceso.ue-prueba.edu.ec' }],
    },
  ]
  /** The history of every provider, whatever its type. */
  const logs = new Map<string, HistoryEntry[]>([
    [idOf(1), [{ id: 'h1', at: ago(60), ...AUTHOR, action: 'PROVIDER_CREATED', changes: [] }]],
    [idOf(2), keycloakLog],
    [idOf(3), []],
    [idOf(4), []],
    [idOf(5), []],
  ])
  const connection: Connection = {
    saved: {
      baseUrl: 'http://keycloak:8080',
      publicUrl: 'https://acceso.ue-prueba.edu.ec',
      realm: 'ue-prueba',
      clientId: 'identity-service',
    },
    log: keycloakLog,
  }

  const record = (log: HistoryEntry[], entry: { action?: string; changes: HistoryChange[]; note?: string }) =>
    log.unshift({ id: `h${log.length + 1}`, at: new Date().toISOString(), ...AUTHOR, ...entry })

  const list = () => reply(200, { providers: providers.map((item) => ({ ...item })) })

  /** Order and activation: the server wants every provider exactly once. */
  function configure(body: { providers?: { id: string; enabled: boolean }[] } | undefined): DemoReply {
    const asked = body?.providers
    if (
      !Array.isArray(asked) ||
      asked.length !== providers.length ||
      new Set(asked.map((item) => item.id)).size !== asked.length ||
      asked.some((item) => !providers.some((current) => current.id === item.id))
    ) {
      return reply(400)
    }
    const next = asked.map(({ id, enabled }) => ({ ...providers.find((current) => current.id === id)!, enabled: enabled === true }))
    const turnedOn = next.some((item) => item.enabled && !item.available && !providers.find((current) => current.id === item.id)!.enabled)
    if (turnedOn) return reply(409, { detail: 'A provider that is not available cannot be activated' })
    if (!next.some((item) => item.enabled)) return reply(409, { detail: 'At least one access provider must stay active' })
    // Each provider keeps what changed in it: whether it is on and the place where it is offered.
    next.forEach((item, at) => {
      const before = providers.find((current) => current.id === item.id)!
      const changes: HistoryChange[] = []
      if (before.enabled !== item.enabled) changes.push({ field: 'enabled', before: before.enabled ? 'Activo' : 'Inactivo', after: item.enabled ? 'Activo' : 'Inactivo' })
      const was = providers.findIndex((current) => current.id === item.id)
      if (was !== at) changes.push({ field: 'position', before: String(was + 1), after: String(at + 1) })
      if (changes.length) record(logs.get(item.id)!, { action: 'PROVIDER_UPDATED', changes })
    })
    providers = next
    return list()
  }

  /** Why the institution cannot keep one more provider, or null. */
  function refusal(kind: AccessProviderKind, name: string): string | null {
    if (providers.length >= MAX_PROVIDERS) return 'The institution cannot keep more providers'
    if (kind === 'LOCAL' && providers.some((item) => item.kind === 'LOCAL')) return 'The institution already has local accounts'
    if (providers.some((item) => item.name.toLowerCase() === name.toLowerCase())) return 'The institution has a provider with that name'
    return null
  }

  function add(body: { kind?: AccessProviderKind; name?: string } | undefined): DemoReply {
    const kind = body?.kind
    const name = body?.name?.trim() ?? ''
    if (!kind || !KINDS.includes(kind) || !name || name.length > MAX_NAME) return reply(400)
    const detail = refusal(kind, name)
    if (detail) return reply(409, { detail })
    // Only Keycloak and the local accounts work today; the rest can be listed but not turned on.
    const created = provider(nextProvider, kind, name, false, kind === 'KEYCLOAK' || kind === 'LOCAL')
    nextProvider += 1
    providers = [...providers, created]
    const log: HistoryEntry[] = []
    logs.set(created.id, log)
    record(log, { action: 'PROVIDER_CREATED', changes: [] })
    return reply(201, created)
  }

  /** Whether something of the connection is missing or is not an address. */
  function isIncomplete(body: Partial<KeycloakConfigurationChange>): boolean {
    return !url.test(body.baseUrl ?? '') || !url.test(body.publicUrl ?? '') || !body.realm?.trim() || !body.clientId?.trim()
  }

  /** Why the test of the connection fails, with the addresses and names that the demo treats as broken. */
  function failure(connection: Connection, body: Partial<KeycloakConfigurationChange>): string | null {
    const secret = body.secret?.trim()
    if (!secret && !connection.saved) return 'SECRET_REQUIRED'
    if (host(body.baseUrl!) === '169.254.169.254') return 'ADDRESS_NOT_ALLOWED'
    if (body.baseUrl!.includes('caido')) return 'UNREACHABLE'
    if (body.realm!.trim() === 'no-existe') return 'REALM_NOT_FOUND'
    if (secret === 'incorrecto') return 'CLIENT_REJECTED'
    return null
  }

  /** What the server checks before it tests the connection. `null` is that it all looks right. */
  function problem(connection: Connection, body: Partial<KeycloakConfigurationChange> | undefined): DemoReply | null {
    if (!body || isIncomplete(body)) return reply(400)
    const reason = failure(connection, body)
    return reason ? reply(422, { reason }) : null
  }

  const clean = (body: Partial<KeycloakConfigurationChange>): KeycloakConfiguration => ({
    baseUrl: withoutTrailingSlashes(body.baseUrl!.trim()),
    publicUrl: withoutTrailingSlashes(body.publicUrl!.trim()),
    realm: body.realm!.trim(),
    clientId: body.clientId!.trim(),
  })

  const FIELDS = ['baseUrl', 'publicUrl', 'realm', 'clientId'] as const
  const differences = (before: KeycloakConfiguration, after: KeycloakConfiguration): HistoryChange[] =>
    FIELDS.filter((field) => before[field] !== after[field]).map((field) => ({ field, before: before[field], after: after[field] }))

  function save(connection: Connection, body: Partial<KeycloakConfigurationChange> | undefined): DemoReply {
    const failed = problem(connection, body)
    if (failed) return failed
    const next = clean(body!)
    const current = connection.saved ?? INSTALLED
    if (next.realm !== current.realm && body!.confirmAccountsThatStopWorking !== true) {
      return reply(409, { accountsThatStopWorking: ACCOUNTS_AT_RISK })
    }
    const changes = differences(current, next)
    if (body!.secret?.trim()) changes.push({ field: 'secret' })
    connection.saved = next
    record(connection.log, { action: 'KEYCLOAK_SAVED', changes })
    return reply(200)
  }

  function restore(connection: Connection, confirmed: boolean): DemoReply {
    const { saved } = connection
    if (!saved) return reply(404)
    if (saved.realm !== INSTALLED.realm && !confirmed) return reply(409, { accountsThatStopWorking: ACCOUNTS_AT_RISK })
    record(connection.log, { action: 'KEYCLOAK_RESTORED', changes: differences(saved, INSTALLED) })
    connection.saved = null
    return reply(200)
  }

  function note(log: HistoryEntry[], body: { note?: unknown } | undefined): DemoReply {
    const text = typeof body?.note === 'string' ? body.note.trim() : ''
    if (!text || text.length > MAX_NOTE) return reply(400)
    record(log, { changes: [], note: text })
    return reply(201)
  }

  function ofProviders(method: string, body: unknown): DemoReply | null {
    if (method === 'GET') return list()
    if (method === 'POST') return add(body as Parameters<typeof add>[0])
    if (method === 'PUT') return configure(body as Parameters<typeof configure>[0])
    return null
  }

  function ofKeycloak(method: string, query: string, body: unknown): DemoReply | null {
    if (method === 'GET') return connection.saved ? reply(200, { ...connection.saved }) : reply(404)
    if (method === 'PUT') return save(connection, body as Parameters<typeof save>[1])
    if (method === 'DELETE') return restore(connection, query.includes('confirmAccountsThatStopWorking=true'))
    return null
  }

  function ofHistory(method: string, log: HistoryEntry[], body: unknown): DemoReply | null {
    if (method === 'GET') return reply(200, { entries: log.slice(0, MAX_ENTRIES).map((entry) => ({ ...entry })) })
    if (method === 'POST') return note(log, body as Parameters<typeof note>[1])
    return null
  }

  return (method: string, address: string, body?: unknown): DemoReply | null => {
    const [path = '', query = ''] = address.split('?')
    if (path === '/v1/access-providers') return ofProviders(method, body)
    if (path === '/v1/keycloak-configuration') return ofKeycloak(method, query, body)
    if (path === '/v1/keycloak-configuration/test' && method === 'POST') {
      return problem(connection, body as Parameters<typeof problem>[1]) ?? reply(200)
    }
    if (path === '/v1/keycloak-configuration/history') return ofHistory(method, connection.log, body)
    // Every provider has a history, whatever its type: the changes to it and the notes of the people.
    const history = /^\/v1\/access-providers\/([^/]+)\/history$/.exec(path)
    if (!history) return null
    const log = logs.get(decodeURIComponent(history[1]!))
    return log ? ofHistory(method, log, body) : reply(404)
  }
}
