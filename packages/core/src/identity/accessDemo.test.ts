import { describe, expect, it } from 'vitest'
import { createAccessDemo } from './accessDemo'
import { createIdentityDemo } from './demo'

const CONNECTION = '/v1/keycloak-configuration'
const HISTORY = `${CONNECTION}/history`
const OWN_HISTORY = (n: number) => `/v1/access-providers/00000000-0000-4000-8000-00000000000${n}/history`
const CONFIG = { baseUrl: 'http://keycloak:8080', publicUrl: 'https://acceso.ue-prueba.edu.ec', realm: 'ue-prueba', clientId: 'identity-service' }

type Provider = { id: string; kind: string; name: string; enabled: boolean; available: boolean }
const providersOf = (send: ReturnType<typeof createAccessDemo>) => (send('GET', '/v1/access-providers')?.body as { providers: Provider[] }).providers
const settings = (providers: Provider[]) => ({ providers: providers.map(({ id, enabled }) => ({ id, enabled })) })

describe('the access providers in the demo', () => {
  it('lists local accounts, Keycloak and others that are not available yet, in order', () => {
    const providers = providersOf(createAccessDemo())
    expect(providers.map((provider) => provider.name)).toEqual([
      'Cuentas locales',
      'Keycloak de la institución',
      'Keycloak de respaldo',
      'Microsoft Entra ID',
      'Active Directory del colegio',
    ])
    expect(providers.filter((provider) => provider.enabled)).toHaveLength(2)
    expect(providers.filter((provider) => !provider.available).map((provider) => provider.kind)).toEqual(['OIDC', 'ACTIVE_DIRECTORY'])
  })

  it('changes the order and the activation, and keeps them', () => {
    const send = createAccessDemo()
    const [local, keycloak, backup, ...others] = providersOf(send)
    const answer = send('PUT', '/v1/access-providers', settings([keycloak!, { ...backup!, enabled: true }, local!, ...others]))
    expect(answer?.status).toBe(200)
    const next = providersOf(send)
    expect(next.slice(0, 3).map((provider) => provider.name)).toEqual(['Keycloak de la institución', 'Keycloak de respaldo', 'Cuentas locales'])
    expect(next[1]?.enabled).toBe(true)
  })

  it('does not turn on one that is not available, nor turn off the last active one', () => {
    const send = createAccessDemo()
    const providers = providersOf(send)
    const entra = providers.find((provider) => provider.kind === 'OIDC')!
    const withEntra = send('PUT', '/v1/access-providers', settings(providers.map((p) => (p.id === entra.id ? { ...p, enabled: true } : p))))
    expect(withEntra).toMatchObject({ status: 409, body: { detail: 'A provider that is not available cannot be activated' } })
    const none = send('PUT', '/v1/access-providers', settings(providers.map((p) => ({ ...p, enabled: false }))))
    expect(none).toMatchObject({ status: 409, body: { detail: 'At least one access provider must stay active' } })
    expect(providersOf(send)).toEqual(providers)
  })

  it('wants every provider exactly once', () => {
    const send = createAccessDemo()
    const [first, ...rest] = providersOf(send)
    expect(send('PUT', '/v1/access-providers', settings(rest))?.status).toBe(400)
    expect(send('PUT', '/v1/access-providers', settings([first!, first!, ...rest.slice(1)]))?.status).toBe(400)
  })

  it('adds a provider at the end, turned off, and refuses a second local one or a repeated name', () => {
    const send = createAccessDemo()
    const added = send('POST', '/v1/access-providers', { kind: 'SAML', name: ' Colegio hermano ' })
    expect(added).toMatchObject({ status: 201, body: { kind: 'SAML', name: 'Colegio hermano', enabled: false, available: false } })
    expect(providersOf(send).at(-1)?.name).toBe('Colegio hermano')
    expect(send('POST', '/v1/access-providers', { kind: 'LOCAL', name: 'Otras locales' })).toMatchObject({ status: 409, body: { detail: 'The institution already has local accounts' } })
    expect(send('POST', '/v1/access-providers', { kind: 'OIDC', name: 'colegio HERMANO' })).toMatchObject({ status: 409, body: { detail: 'The institution has a provider with that name' } })
    expect(send('POST', '/v1/access-providers', { kind: 'OIDC', name: '  ' })?.status).toBe(400)
  })
})

describe('the connection of each Keycloak provider in the demo', () => {
  it('has a saved configuration, and never sends the secret', () => {
    const answer = createAccessDemo()('GET', CONNECTION)
    expect(answer).toEqual({ status: 200, body: CONFIG })
  })

  it('saves a change that keeps the realm, writes it in the history and shows it', () => {
    const send = createAccessDemo()
    expect(send('PUT', CONNECTION, { ...CONFIG, publicUrl: 'https://login.ue-prueba.edu.ec/', secret: 'nuevo' })?.status).toBe(200)
    expect(send('GET', CONNECTION)?.body).toMatchObject({ publicUrl: 'https://login.ue-prueba.edu.ec' })
    const entries = (send('GET', HISTORY)?.body as { entries: { action?: string; changes: { field: string }[] }[] }).entries
    expect(entries[0]).toMatchObject({ action: 'KEYCLOAK_SAVED', changes: [{ field: 'publicUrl' }, { field: 'secret' }] })
    expect(entries).toHaveLength(4)
  })

  it('asks before it changes the realm, because accounts would stop working', () => {
    const send = createAccessDemo()
    const change = { ...CONFIG, realm: 'otro-realm', secret: 's' }
    expect(send('PUT', CONNECTION, change)).toMatchObject({ status: 409, body: { accountsThatStopWorking: 12 } })
    expect(send('GET', CONNECTION)?.body).toMatchObject({ realm: 'ue-prueba' })
    expect(send('PUT', CONNECTION, { ...change, confirmAccountsThatStopWorking: true })?.status).toBe(200)
    expect(send('GET', CONNECTION)?.body).toMatchObject({ realm: 'otro-realm' })
  })

  it('explains why a connection fails, without changing anything', () => {
    const send = createAccessDemo()
    const reason = (body: object) => send('POST', `${CONNECTION}/test`, { ...CONFIG, ...body })
    expect(reason({ baseUrl: 'http://169.254.169.254' })).toMatchObject({ status: 422, body: { reason: 'ADDRESS_NOT_ALLOWED' } })
    expect(reason({ baseUrl: 'http://keycloak-caido:8080' })).toMatchObject({ status: 422, body: { reason: 'UNREACHABLE' } })
    expect(reason({ realm: 'no-existe' })).toMatchObject({ status: 422, body: { reason: 'REALM_NOT_FOUND' } })
    expect(reason({ secret: 'incorrecto' })).toMatchObject({ status: 422, body: { reason: 'CLIENT_REJECTED' } })
    expect(reason({ realm: '' })?.status).toBe(400)
    expect(reason({ publicUrl: 'acceso.local' })?.status).toBe(400)
    expect(reason({})?.status).toBe(200)
    expect(send('PUT', CONNECTION, { ...CONFIG, realm: 'no-existe', confirmAccountsThatStopWorking: true })?.status).toBe(422)
    expect(send('GET', CONNECTION)?.body).toEqual(CONFIG)
  })

  it('goes back to the configuration of the installation, and then asks for a secret to save again', () => {
    const send = createAccessDemo()
    expect(send('DELETE', CONNECTION)?.status).toBe(409)
    expect(send('DELETE', `${CONNECTION}?confirmAccountsThatStopWorking=true`)?.status).toBe(200)
    expect(send('GET', CONNECTION)?.status).toBe(404)
    expect(send('DELETE', CONNECTION)?.status).toBe(404)
    expect(send('PUT', CONNECTION, { ...CONFIG, confirmAccountsThatStopWorking: true })).toMatchObject({ status: 422, body: { reason: 'SECRET_REQUIRED' } })
  })

  it('keeps notes in the history, the most recent first', () => {
    const send = createAccessDemo()
    expect(send('POST', HISTORY, { note: '  Revisado con el proveedor  ' })?.status).toBe(201)
    expect(send('POST', HISTORY, { note: ' ' })?.status).toBe(400)
    const entries = (send('GET', HISTORY)?.body as { entries: { note?: string; authorName?: string }[] }).entries
    expect(entries[0]).toMatchObject({ note: 'Revisado con el proveedor', authorName: 'María López' })
    expect(entries).toHaveLength(4)
  })

  it('has one connection for the institution, whatever the number of Keycloak methods', () => {
    const send = createAccessDemo()
    expect(send('POST', '/v1/access-providers', { kind: 'KEYCLOAK', name: 'Keycloak del distrito' })?.status).toBe(201)
    expect(send('GET', CONNECTION)?.body).toEqual(CONFIG)
    expect(send('GET', `/v1/access-providers/00000000-0000-4000-8000-000000000002/keycloak-configuration`)).toBeNull()
  })

  it('keeps a history for every provider, whatever its type, with what changed in it', () => {
    const send = createAccessDemo()
    const local = OWN_HISTORY(1)
    const entries = () => (send('GET', local)?.body as { entries: { action?: string; changes: { field: string; before?: string; after?: string }[] }[] }).entries
    expect(entries()).toHaveLength(1)
    // Turning on the second Keycloak provider and moving it to the first place is written in its history.
    const [first, second, third, ...others] = providersOf(send)
    expect(send('PUT', '/v1/access-providers', settings([{ ...third!, enabled: true }, first!, second!, ...others]))?.status).toBe(200)
    expect((send('GET', OWN_HISTORY(3))?.body as { entries: { action?: string; changes: unknown[] }[] }).entries[0]).toMatchObject({
      action: 'PROVIDER_UPDATED',
      changes: [
        { field: 'enabled', before: 'Inactivo', after: 'Activo' },
        { field: 'position', before: '3', after: '1' },
      ],
    })
    // The ones that only moved over also say so; the ones that did not change say nothing.
    expect(entries()[0]).toMatchObject({ action: 'PROVIDER_UPDATED', changes: [{ field: 'position', before: '1', after: '2' }] })
    expect(send('POST', local, { note: 'Revisado' })?.status).toBe(201)
    expect(send('GET', '/v1/access-providers/no-existe/history')?.status).toBe(404)
  })

  it('does not answer other routes', () => {
    expect(createAccessDemo()('GET', '/v1/users')).toBeNull()
  })
})

describe('the identity demo', () => {
  it('also answers the access methods, so the screens work with no server', () => {
    const send = createIdentityDemo()
    expect(send('GET', '/v1/access-providers')?.status).toBe(200)
    expect(send('GET', CONNECTION)?.status).toBe(200)
  })
})
