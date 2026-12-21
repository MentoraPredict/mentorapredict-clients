import { describe, expect, it } from 'vitest'
import { createApiClient } from '../api'
import {
  changeIntegration,
  createIntegration,
  listDeliveries,
  listIntegrations,
  readIntegration,
  testIntegration,
  type Delivery,
  type DeliveryFilter,
  type IntegrationRequest,
} from './api'
import { createIntegrationsDemo } from './demo'
import { eventText, isSafeEndpoint, PROVIDER_RULES, providersOf, testTitle } from './texts'

function demoApi() {
  const handle = createIntegrationsDemo()
  return createApiClient('', async () => 'token', async (input, init) => {
    const answer = handle(init?.method ?? 'GET', String(input), init?.body ? JSON.parse(String(init.body)) : undefined)
    if (!answer) return new Response(null, { status: 404 })
    return new Response(JSON.stringify(answer.body), { status: answer.status })
  })
}

const N8N = '00000000-0000-4000-8000-000000000000'
const FIRST = '50000000-0000-4000-8000-000000000001'
const FAILING = '50000000-0000-4000-8000-000000000002'
const AI = '50000000-0000-4000-8000-000000000003'

const NEW_N8N: IntegrationRequest = { kind: 'AUTOMATION', provider: 'N8N', name: 'Otro n8n', endpoint: 'https://flujos.example.org', secret: 'clave-secreta' }

describe('connections', () => {
  it('lists the invented ones, and only the kind that is asked for', async () => {
    const api = demoApi()
    const all = await listIntegrations(api)
    expect(all.ok && all.data.items.map((item) => item.name)).toEqual(['n8n de la institución', 'Envío de comunicados', 'Resumen de alertas'])
    const models = await listIntegrations(api, 'AI_MODEL')
    expect(models.ok && models.data.items.map((item) => item.id)).toEqual([AI])
    expect((await listIntegrations(api, 'AUTOMATION')).ok).toBe(true)
  })

  it('never gives a secret back, only whether there is one', async () => {
    const api = demoApi()
    const created = await createIntegration(api, NEW_N8N)
    expect(created.ok && created.data.secretSet).toBe(true)
    expect(JSON.stringify(created)).not.toContain('clave-secreta')
    const read = await readIntegration(api, created.ok ? created.data.id : '')
    expect(JSON.stringify(read)).not.toContain('clave-secreta')
  })

  it('creates one off, untested and with no history of tests', async () => {
    const api = demoApi()
    const created = await createIntegration(api, NEW_N8N)
    expect(created).toMatchObject({ ok: true, status: 201, data: { enabled: false, status: 'UNTESTED', provider: 'N8N', endpoint: 'https://flujos.example.org' } })
    expect(created.ok && created.data.lastTest).toBeUndefined()
    const list = await listIntegrations(api)
    expect(list.ok && list.data.items).toHaveLength(4)
  })

  it('creates a model without an address when the provider has its own, and without a secret to add it later', async () => {
    const api = demoApi()
    const created = await createIntegration(api, { kind: 'AI_MODEL', provider: 'OPENAI', name: 'Otro modelo', model: 'gpt-5' })
    expect(created).toMatchObject({ ok: true, data: { secretSet: false, model: 'gpt-5' } })
    expect(created.ok && created.data.endpoint).toBeUndefined()
  })

  it('refuses what the rules of the provider do not allow', async () => {
    const api = demoApi()
    const attempts: [Partial<IntegrationRequest>, string][] = [
      [{ ...NEW_N8N, provider: undefined as never }, 'proveedor'],
      [{ ...NEW_N8N, kind: 'AI_MODEL' }, 'no corresponde'],
      [{ ...NEW_N8N, name: '   ' }, 'nombre'],
      [{ ...NEW_N8N, name: 'x'.repeat(81) }, 'nombre'],
      [{ ...NEW_N8N, endpoint: undefined as never }, 'dirección'],
      [{ ...NEW_N8N, endpoint: 'http://inseguro.example.org' }, 'https'],
      [{ ...NEW_N8N, endpoint: 'no es una dirección' }, 'https'],
      [{ ...NEW_N8N, secret: 'x'.repeat(501) }, 'clave'],
      [{ kind: 'AI_MODEL', provider: 'ANTHROPIC', name: 'Sin modelo' }, 'modelo'],
      [{ kind: 'AI_MODEL', provider: 'ANTHROPIC', name: 'Con dirección', model: 'm', endpoint: 'https://otro.example.org' }, 'propia dirección'],
      [{ kind: 'AI_MODEL', provider: 'OLLAMA', name: 'Con clave', model: 'm', endpoint: 'http://localhost:11434', secret: 'algo' }, 'no usa una clave'],
      [{ ...NEW_N8N, model: 'un-modelo' }, 'no usa un modelo'],
    ]
    for (const [request, word] of attempts) {
      const answer = await createIntegration(api, request as IntegrationRequest)
      expect(answer.ok, JSON.stringify(request)).toBe(false)
      expect(JSON.stringify(!answer.ok && answer.body)).toContain(word)
    }
    const list = await listIntegrations(api)
    expect(list.ok && list.data.items).toHaveLength(3)
  })

  it('accepts the address of the computer itself, and says "duplicate" for a name that is taken', async () => {
    const api = demoApi()
    const local = await createIntegration(api, { kind: 'AI_MODEL', provider: 'OLLAMA', name: 'Modelo local', model: 'llama3', endpoint: 'http://localhost:11434' })
    expect(local.ok).toBe(true)
    const again = await createIntegration(api, { ...NEW_N8N, name: 'N8N DE LA INSTITUCIÓN' })
    expect(again).toMatchObject({ ok: false, failure: 'conflict' })
  })

  it('answers that a connection does not exist', async () => {
    const api = demoApi()
    expect(await readIntegration(api, N8N)).toMatchObject({ ok: false, failure: 'not-found' })
    expect(await changeIntegration(api, N8N, { enabled: true })).toMatchObject({ ok: false, failure: 'not-found' })
    expect(await testIntegration(api, N8N)).toMatchObject({ ok: false, failure: 'not-found' })
  })
})

describe('changes', () => {
  it('turns one on and off, and changes the name, and nothing else moves', async () => {
    const api = demoApi()
    const on = await changeIntegration(api, AI, { enabled: true, name: 'Resumen de casos' })
    expect(on).toMatchObject({ ok: true, data: { enabled: true, name: 'Resumen de casos', model: 'claude-sonnet-5-5', secretSet: true } })
    const off = await changeIntegration(api, AI, { enabled: false })
    expect(off).toMatchObject({ ok: true, data: { enabled: false, name: 'Resumen de casos' } })
  })

  it('has to be tried again after the address, the model or the secret change', async () => {
    const api = demoApi()
    const before = await readIntegration(api, FIRST)
    expect(before).toMatchObject({ ok: true, data: { status: 'CONNECTED' } })
    for (const change of [{ endpoint: 'https://otro.example.org' }, { secret: 'nueva' }]) {
      await testIntegration(api, FIRST)
      const after = await changeIntegration(api, FIRST, change)
      expect(after).toMatchObject({ ok: true, data: { status: 'UNTESTED' } })
      expect(after.ok && after.data.lastTest).toBeUndefined()
    }
    // Only the name or the state leave the last test as it was.
    await testIntegration(api, FIRST)
    const renamed = await changeIntegration(api, FIRST, { name: 'Flujos', enabled: false })
    expect(renamed).toMatchObject({ ok: true, data: { status: 'CONNECTED' } })
  })

  it('keeps a stored secret when none is sent, and never returns the new one', async () => {
    const api = demoApi()
    const kept = await changeIntegration(api, FIRST, { name: 'Con la clave de siempre' })
    expect(kept).toMatchObject({ ok: true, data: { secretSet: true } })
    const replaced = await changeIntegration(api, FIRST, { secret: 'otra-clave-secreta' })
    expect(replaced).toMatchObject({ ok: true, data: { secretSet: true } })
    expect(JSON.stringify(replaced)).not.toContain('otra-clave-secreta')
  })

  it('refuses a change that does not fit', async () => {
    const api = demoApi()
    const attempts: [Record<string, unknown>, string][] = [
      [{ name: '' }, 'nombre'],
      [{ enabled: 'si' }, 'verdadero'],
      [{ endpoint: 'ftp://x.example.org' }, 'https'],
      [{ secret: '' }, 'clave'],
      [{ model: 'm' }, 'no usa un modelo'],
    ]
    for (const [change, word] of attempts) {
      const answer = await changeIntegration(api, FIRST, change)
      expect(answer.ok, JSON.stringify(change)).toBe(false)
      expect(JSON.stringify(!answer.ok && answer.body)).toContain(word)
    }
    expect(await changeIntegration(api, AI, { endpoint: 'https://x.example.org' })).toMatchObject({ ok: false, failure: 'invalid' })
    expect(await changeIntegration(api, FIRST, { name: 'Envío de comunicados' })).toMatchObject({ ok: false, failure: 'conflict' })
  })
})

describe('tests of the connection', () => {
  it('say that it works, with how long it took, and mark the connection as connected', async () => {
    const api = demoApi()
    const answer = await testIntegration(api, FIRST)
    expect(answer).toMatchObject({ ok: true, data: { ok: true, message: 'Respondió correctamente.' } })
    expect(answer.ok && answer.data.latencyMs).toBeGreaterThan(0)
    expect(await readIntegration(api, FIRST)).toMatchObject({ ok: true, data: { status: 'CONNECTED' } })
  })

  it('fail without a secret when the provider needs one, and then work once it is stored', async () => {
    const api = demoApi()
    const created = await createIntegration(api, { kind: 'AI_MODEL', provider: 'OPENAI', name: 'Sin clave', model: 'gpt-5' })
    const id = created.ok ? created.data.id : ''
    const failed = await testIntegration(api, id)
    expect(failed).toMatchObject({ ok: true, data: { ok: false } })
    expect(failed.ok && failed.data.message).toContain('Falta la clave')
    expect(await readIntegration(api, id)).toMatchObject({ ok: true, data: { status: 'FAILING' } })

    await changeIntegration(api, id, { secret: 'clave' })
    expect(await testIntegration(api, id)).toMatchObject({ ok: true, data: { ok: true } })
  })

  it('do not need a secret for a provider that has none', async () => {
    const api = demoApi()
    const created = await createIntegration(api, { kind: 'AI_MODEL', provider: 'OLLAMA', name: 'Local', model: 'llama3', endpoint: 'http://localhost:11434' })
    expect(await testIntegration(api, created.ok ? created.data.id : '')).toMatchObject({ ok: true, data: { ok: true } })
  })

  it('fail for an address that does not exist, and work after the address is corrected', async () => {
    const api = demoApi()
    expect(await readIntegration(api, FAILING)).toMatchObject({ ok: true, data: { status: 'FAILING' } })
    expect(await testIntegration(api, FAILING)).toMatchObject({ ok: true, data: { ok: false } })
    await changeIntegration(api, FAILING, { endpoint: 'https://envios.example.org' })
    expect(await testIntegration(api, FAILING)).toMatchObject({ ok: true, data: { ok: true } })
    expect(await readIntegration(api, FAILING)).toMatchObject({ ok: true, data: { status: 'CONNECTED' } })
  })
})

describe('deliveries', () => {
  async function every(api: ReturnType<typeof demoApi>, filter: DeliveryFilter = {}) {
    const items: Delivery[] = []
    let cursor: string | undefined
    do {
      const answer = await listDeliveries(api, filter, cursor === undefined ? { limit: 10 } : { limit: 10, cursor })
      if (!answer.ok) throw new Error('the demo answers the query')
      items.push(...answer.data.items)
      cursor = answer.data.nextCursor
    } while (cursor)
    return items
  }

  it('come newest first, page by page, with no repeats', async () => {
    const api = demoApi()
    const items = await every(api)
    expect(items).toHaveLength(30)
    expect(new Set(items.map((item) => item.id)).size).toBe(30)
    const times = items.map((item) => Date.parse(item.occurredAt))
    expect(times).toEqual([...times].sort((a, b) => b - a))
  })

  it('can be filtered by connection and by state', async () => {
    const api = demoApi()
    expect((await every(api, { integrationId: FAILING })).every((item) => item.status === 'FAILED' && item.error)).toBe(true)
    expect(await every(api, { integrationId: AI })).toEqual([])
    const retrying = await every(api, { status: 'RETRYING' })
    expect(retrying.map((item) => item.attempts)).toEqual([2, 2])
    expect((await every(api, { integrationId: FIRST, status: 'DELIVERED' })).length).toBe(22)
  })

  it('refuse a state, a limit and a cursor that do not exist', async () => {
    const api = demoApi()
    expect(await listDeliveries(api, { status: 'LOST' as never })).toMatchObject({ ok: false, failure: 'invalid' })
    expect(await listDeliveries(api, {}, { limit: 0 })).toMatchObject({ ok: false, failure: 'invalid' })
    expect(await listDeliveries(api, {}, { limit: 101 })).toMatchObject({ ok: false, failure: 'invalid' })
    expect(await listDeliveries(api, {}, { cursor: 'nadie' })).toMatchObject({ ok: false, failure: 'invalid' })
  })

  it('include the tests that were made, the newest on top', async () => {
    const api = demoApi()
    await testIntegration(api, FAILING)
    await testIntegration(api, FIRST)
    const first = await listDeliveries(api, {}, { limit: 2 })
    expect(first.ok && first.data.items.map((item) => [item.integrationId, item.event, item.status])).toEqual([
      [FIRST, 'test.ping', 'DELIVERED'],
      [FAILING, 'test.ping', 'FAILED'],
    ])
  })
})

describe('texts and rules', () => {
  it('has the providers of each kind, and their rules agree with the kind', () => {
    expect(providersOf('AUTOMATION')).toEqual(['N8N', 'WEBHOOK'])
    expect(providersOf('AI_MODEL')).toEqual(['ANTHROPIC', 'OPENAI', 'AZURE_OPENAI', 'OLLAMA'])
    for (const provider of providersOf('AUTOMATION')) expect(PROVIDER_RULES[provider].model).toBe(false)
    for (const provider of providersOf('AI_MODEL')) expect(PROVIDER_RULES[provider].model).toBe(true)
  })

  it('accepts only secure addresses, or the computer itself', () => {
    expect(isSafeEndpoint('https://n8n.example.org')).toBe(true)
    expect(isSafeEndpoint(' http://localhost:5678 ')).toBe(true)
    expect(isSafeEndpoint('http://127.0.0.1:11434')).toBe(true)
    for (const bad of ['http://example.org', 'javascript:alert(1)', 'ftp://x.org', 'no es una dirección', '']) expect(isSafeEndpoint(bad)).toBe(false)
  })

  it('names the events, and shows an unknown one as it is', () => {
    expect(eventText('alert.created')).toBe('Se creó una alerta temprana')
    expect(eventText('algo.nuevo')).toBe('algo.nuevo')
    expect(testTitle(true)).toBe('La conexión funciona')
    expect(testTitle(false)).toBe('La conexión falló')
  })
})
