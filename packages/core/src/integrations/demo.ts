import type { DemoReply } from '../tenant/demo'
import { MAX_PAGE } from './api'
import type {
  Delivery,
  DeliveryStatus,
  Integration,
  IntegrationChange,
  IntegrationKind,
  IntegrationProvider,
  IntegrationRequest,
  IntegrationTest,
} from './contract'
import { isSafeEndpoint, PROVIDER_RULES } from './texts'

const reply = (status: number, body: unknown = null): DemoReply => ({ status, body })

const problem = (status: number, detail: string): DemoReply =>
  reply(status, {
    type: 'about:blank',
    title: status === 400 ? 'Solicitud inválida' : status === 409 ? 'Conflicto' : 'No encontrado',
    status,
    detail,
  })

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const uuid = (prefix: string, n: number) => `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`
const integrationId = (n: number) => uuid('50000000', n)
const deliveryId = (n: number) => uuid('60000000', n)

const KINDS: readonly IntegrationKind[] = ['AUTOMATION', 'AI_MODEL']
const STATUSES: readonly DeliveryStatus[] = ['DELIVERED', 'RETRYING', 'FAILED']
const NAME_MAX = 80
const SECRET_MAX = 500
const DEFAULT_PAGE = 50

/** The address that never resolves: a connection to it fails, so the failed test can be seen and then fixed by changing the address. */
const isUnreachable = (endpoint: string | undefined) => endpoint !== undefined && new URL(endpoint).hostname.endsWith('.invalid')

/**
 * Answers like the proposed integration-service, in memory and with invented connections, to see the screens
 * with no server. Nothing leaves the computer: a "test" only applies the rules written here. A secret is
 * kept only as a yes or a no, as the real service would answer.
 */
export function createIntegrationsDemo(now: () => number = Date.now) {
  const started = now()
  const ago = (milliseconds: number) => new Date(started - milliseconds).toISOString()

  const rows: Integration[] = [
    {
      id: integrationId(1),
      kind: 'AUTOMATION',
      provider: 'N8N',
      name: 'n8n de la institución',
      endpoint: 'https://n8n.example.org',
      enabled: true,
      secretSet: true,
      status: 'CONNECTED',
      lastTest: { testedAt: ago(2 * HOUR), ok: true, latencyMs: 142, message: 'Respondió correctamente.' },
      createdAt: ago(30 * 24 * HOUR),
      updatedAt: ago(2 * HOUR),
    },
    {
      id: integrationId(2),
      kind: 'AUTOMATION',
      provider: 'WEBHOOK',
      name: 'Envío de comunicados',
      endpoint: 'https://envios.invalid',
      enabled: true,
      secretSet: true,
      status: 'FAILING',
      lastTest: { testedAt: ago(40 * MINUTE), ok: false, message: 'No se pudo llegar a la dirección: el nombre no existe.' },
      createdAt: ago(12 * 24 * HOUR),
      updatedAt: ago(40 * MINUTE),
    },
    {
      id: integrationId(3),
      kind: 'AI_MODEL',
      provider: 'ANTHROPIC',
      name: 'Resumen de alertas',
      model: 'claude-sonnet-5-5',
      enabled: false,
      secretSet: true,
      status: 'UNTESTED',
      createdAt: ago(3 * 24 * HOUR),
      updatedAt: ago(3 * 24 * HOUR),
    },
  ]

  const deliveries: Delivery[] = []
  const addDelivery = (delivery: Omit<Delivery, 'id'>) => deliveries.push({ id: deliveryId(deliveries.length + 1), ...delivery })

  // Oldest first, as they happened: the service answers the newest first.
  const events = ['alert.created', 'attendance.closed', 'announcement.published'] as const
  for (let n = 0; n < 24; n++) {
    const failedRetrying = n === 9 || n === 21
    addDelivery({
      integrationId: integrationId(1),
      event: events[n % events.length]!,
      status: failedRetrying ? 'RETRYING' : 'DELIVERED',
      attempts: failedRetrying ? 2 : 1,
      occurredAt: ago((26 - n) * 25 * MINUTE),
      durationMs: 120 + ((n * 37) % 90),
    })
  }
  for (let n = 0; n < 6; n++) {
    addDelivery({
      integrationId: integrationId(2),
      event: 'announcement.published',
      status: 'FAILED',
      attempts: 3,
      occurredAt: ago((7 - n) * 3 * HOUR),
      error: 'No se pudo llegar a la dirección: el nombre no existe.',
    })
  }
  deliveries.sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt))
  deliveries.forEach((delivery, index) => {
    delivery.id = deliveryId(index + 1)
  })

  let created = 100

  const copy = (row: Integration): Integration => ({ ...row, ...(row.lastTest && { lastTest: { ...row.lastTest } }) })
  const taken = (name: string, except?: string) =>
    rows.some((row) => row.id !== except && row.name.toLowerCase() === name.trim().toLowerCase())

  /** The checks that a request must pass, for a request that creates and for one that changes. */
  function checkFields(provider: IntegrationProvider, fields: { endpoint?: unknown; model?: unknown; secret?: unknown }): string | null {
    const rules = PROVIDER_RULES[provider]
    if (fields.endpoint !== undefined) {
      if (rules.endpoint === 'none') return 'Este proveedor tiene su propia dirección: no se escribe.'
      if (typeof fields.endpoint !== 'string' || !isSafeEndpoint(fields.endpoint)) return 'La dirección debe empezar con https:// (o http://localhost).'
    }
    if (fields.model !== undefined) {
      if (!rules.model) return 'Este tipo de conexión no usa un modelo.'
      if (typeof fields.model !== 'string' || !fields.model.trim() || fields.model.length > NAME_MAX) return 'Escriba el nombre del modelo.'
    }
    if (fields.secret !== undefined) {
      if (rules.secret === 'none') return 'Este proveedor no usa una clave.'
      if (typeof fields.secret !== 'string' || !fields.secret || fields.secret.length > SECRET_MAX) return 'La clave debe tener entre 1 y 500 caracteres.'
    }
    return null
  }

  function create(body: unknown): DemoReply {
    const request = (body ?? {}) as Partial<IntegrationRequest>
    const provider = request.provider
    if (!provider || !(provider in PROVIDER_RULES)) return problem(400, 'Elija un proveedor.')
    const rules = PROVIDER_RULES[provider]
    if (request.kind !== rules.kind) return problem(400, 'El proveedor no corresponde al tipo de conexión.')
    const name = typeof request.name === 'string' ? request.name.trim() : ''
    if (!name || name.length > NAME_MAX) return problem(400, 'Escriba un nombre de hasta 80 caracteres.')
    if (rules.endpoint === 'required' && !request.endpoint) return problem(400, 'Escriba la dirección.')
    if (rules.model && !request.model) return problem(400, 'Escriba el nombre del modelo.')
    const invalid = checkFields(provider, request)
    if (invalid) return problem(400, invalid)
    if (taken(name)) return problem(409, 'Ya hay una conexión con ese nombre.')

    created += 1
    const moment = new Date(now()).toISOString()
    const row: Integration = {
      id: integrationId(created),
      kind: rules.kind,
      provider,
      name,
      ...(request.endpoint && { endpoint: request.endpoint.trim() }),
      ...(request.model && { model: request.model.trim() }),
      enabled: false,
      secretSet: Boolean(request.secret),
      status: 'UNTESTED',
      createdAt: moment,
      updatedAt: moment,
    }
    rows.push(row)
    return reply(201, copy(row))
  }

  function change(row: Integration, body: unknown): DemoReply {
    const request = (body ?? {}) as IntegrationChange
    if (request.name !== undefined) {
      const name = typeof request.name === 'string' ? request.name.trim() : ''
      if (!name || name.length > NAME_MAX) return problem(400, 'Escriba un nombre de hasta 80 caracteres.')
      if (taken(name, row.id)) return problem(409, 'Ya hay una conexión con ese nombre.')
    }
    if (request.enabled !== undefined && typeof request.enabled !== 'boolean') return problem(400, 'El estado debe ser verdadero o falso.')
    const invalid = checkFields(row.provider, request)
    if (invalid) return problem(400, invalid)

    const reconnects = request.endpoint !== undefined || request.secret !== undefined || request.model !== undefined
    if (request.name !== undefined) row.name = request.name.trim()
    if (request.endpoint !== undefined) row.endpoint = request.endpoint.trim()
    if (request.model !== undefined) row.model = request.model.trim()
    if (request.enabled !== undefined) row.enabled = request.enabled
    if (request.secret !== undefined) row.secretSet = true
    // What was tried is no longer what is set up: it has to be tried again.
    if (reconnects) {
      row.status = 'UNTESTED'
      delete row.lastTest
    }
    row.updatedAt = new Date(now()).toISOString()
    return reply(200, copy(row))
  }

  function test(row: Integration): DemoReply {
    const rules = PROVIDER_RULES[row.provider]
    const testedAt = new Date(now()).toISOString()
    let result: IntegrationTest
    if (rules.secret === 'required' && !row.secretSet) {
      result = { testedAt, ok: false, message: 'Falta la clave: guárdela y pruebe de nuevo.' }
    } else if (isUnreachable(row.endpoint)) {
      result = { testedAt, ok: false, message: 'No se pudo llegar a la dirección: el nombre no existe.' }
    } else {
      result = { testedAt, ok: true, latencyMs: 90 + row.name.length * 3, message: 'Respondió correctamente.' }
    }
    row.lastTest = result
    row.status = result.ok ? 'CONNECTED' : 'FAILING'
    addDelivery({
      integrationId: row.id,
      event: 'test.ping',
      status: result.ok ? 'DELIVERED' : 'FAILED',
      attempts: 1,
      occurredAt: testedAt,
      ...(result.latencyMs !== undefined && { durationMs: result.latencyMs }),
      ...(!result.ok && { error: result.message }),
    })
    return reply(200, { ...result })
  }

  function listDeliveries(params: URLSearchParams): DemoReply {
    const status = params.get('status')
    if (status !== null && !STATUSES.includes(status as DeliveryStatus)) return problem(400, 'El estado del envío no es válido.')
    const limitText = params.get('limit')
    const limit = limitText === null ? DEFAULT_PAGE : Number(limitText)
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE) return problem(400, `El límite debe ser un número entre 1 y ${MAX_PAGE}.`)
    const matches = deliveries
      .filter((delivery) => (params.get('integrationId') === null || delivery.integrationId === params.get('integrationId')) && (status === null || delivery.status === status))
      .reverse()
    const cursor = params.get('cursor')
    let start = 0
    if (cursor !== null) {
      const at = matches.findIndex((delivery) => delivery.id === cursor)
      if (at < 0) return problem(400, 'El cursor no es válido.')
      start = at + 1
    }
    const slice = matches.slice(start, start + limit)
    const more = start + limit < matches.length
    return reply(200, { items: slice.map((item) => ({ ...item })), ...(more && { nextCursor: slice.at(-1)!.id }) })
  }

  return (method: string, path: string, body?: unknown): DemoReply | null => {
    const [pathname = '', search = ''] = path.split('?')
    const params = new URLSearchParams(search)

    if (pathname === '/v1/integrations' && method === 'GET') {
      const kind = params.get('kind')
      if (kind !== null && !KINDS.includes(kind as IntegrationKind)) return problem(400, 'El tipo debe ser AUTOMATION o AI_MODEL.')
      return reply(200, { items: rows.filter((row) => kind === null || row.kind === kind).map(copy) })
    }
    if (pathname === '/v1/integrations' && method === 'POST') return create(body)
    if (pathname === '/v1/integration-deliveries' && method === 'GET') return listDeliveries(params)

    const one = /^\/v1\/integrations\/([^/]+)(\/tests)?$/.exec(pathname)
    if (!one) return null
    const row = rows.find((item) => item.id === decodeURIComponent(one[1]!))
    if (!row) return problem(404, 'No hay una conexión con ese identificador en esta institución.')
    if (!one[2] && method === 'GET') return reply(200, copy(row))
    if (!one[2] && method === 'PATCH') return change(row, body)
    if (one[2] && method === 'POST') return test(row)
    return null
  }
}
