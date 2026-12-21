import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const PROVIDERS = 'GET /v1/access-providers'
// Each Keycloak provider has its own connection.
const PROVIDER = { id: 'a1111111-1111-4111-8111-111111111111', kind: 'KEYCLOAK', name: 'Keycloak de la institución', enabled: true, available: true }
const CONNECTION = '/v1/keycloak-configuration'
const PAGE = `/settings/access-methods/${PROVIDER.id}`
const READ = `GET ${CONNECTION}`
const TEST = `POST ${CONNECTION}/test`
const SAVE = `PUT ${CONNECTION}`
const RESTORE = `DELETE ${CONNECTION}`
// The history is the one of the method, whatever its type.
const HISTORY = 'GET /v1/keycloak-configuration/history'
const NOTE = 'POST /v1/keycloak-configuration/history'
const WITH_PROVIDER = { status: 200, body: { providers: [PROVIDER] } }
const NO_HISTORY = { status: 200, body: { entries: [] } }
const CONFIRMED_RESTORE = `${RESTORE}?confirmAccountsThatStopWorking=true`

const SAVED = { baseUrl: 'http://keycloak:8080', publicUrl: 'http://localhost:8180', realm: 'mentora', clientId: 'identity-service' }

const field = (label: string) => screen.getByLabelText(label)
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))

async function open(routes: Parameters<typeof createFakeApi>[0] = {}) {
  const fake = createFakeApi({
    [PROVIDERS]: WITH_PROVIDER,
    [READ]: { status: 200, body: SAVED },
    [HISTORY]: NO_HISTORY,
    ...routes,
  })
  await renderSignedIn(PAGE, { api: fake.api })
  await screen.findByLabelText('Dirección interna')
  return fake
}

async function fill() {
  await userEvent.type(field('Dirección interna'), SAVED.baseUrl)
  await userEvent.type(field('Dirección pública'), SAVED.publicUrl)
  await userEvent.type(field('Realm'), SAVED.realm)
  await userEvent.type(field('Identificador del cliente'), SAVED.clientId)
}

describe('keycloak configuration', () => {
  it('starts empty without a saved configuration and requires the secret', async () => {
    const { sent } = await open({ [READ]: { status: 404 } })
    expect(screen.getByText('No hay una configuración guardada: se usa la de la instalación.')).toBeInTheDocument()
    expect(screen.getByText(/no migra ni vincula las cuentas existentes/)).toBeInTheDocument()
    await fill()
    await press('Probar conexión')

    expect(screen.getByText('Escriba el secreto del cliente.')).toBeInTheDocument()
    expect(field('Secreto del cliente')).toHaveFocus()
    expect(sent(TEST)).toEqual([])
    expect(screen.queryByRole('button', { name: 'Volver a la configuración original' })).not.toBeInTheDocument()
  })

  it('tests without saving, then saves and forgets the secret', async () => {
    const { sent } = await open({ [READ]: { status: 404 }, [TEST]: { status: 204 }, [SAVE]: { status: 204 } })
    await fill()
    expect(field('Secreto del cliente')).toHaveAttribute('type', 'password')
    await userEvent.type(field('Secreto del cliente'), 's3creto')

    await press('Probar conexión')
    expect(await screen.findByText('Conexión comprobada')).toBeInTheDocument()
    expect(sent(SAVE)).toEqual([])
    expect(field('Secreto del cliente')).toHaveValue('s3creto')

    await press('Guardar configuración')
    expect(await screen.findByText('Configuración de Keycloak guardada')).toBeInTheDocument()
    expect(sent(SAVE)).toEqual([{ ...SAVED, secret: 's3creto' }])
    expect(field('Secreto del cliente')).toHaveValue('')
    expect(JSON.stringify([{ ...localStorage }, { ...sessionStorage }])).not.toContain('s3creto')
  })

  it('keeps the saved secret by leaving it out of the request', async () => {
    const { sent } = await open({ [SAVE]: { status: 204 } })
    expect(field('Realm')).toHaveValue('mentora')
    // Without changes there is nothing to save, so the button is not there yet.
    expect(screen.queryByRole('button', { name: 'Guardar configuración' })).not.toBeInTheDocument()
    await userEvent.type(field('Realm'), '-2')
    await press('Guardar configuración')

    expect(await screen.findByText('Configuración de Keycloak guardada')).toBeInTheDocument()
    expect(sent(SAVE)).toEqual([{ ...SAVED, realm: 'mentora-2' }])
    // The history is read again after a change.
    await vi.waitFor(() => expect(sent(HISTORY)).toHaveLength(2))
  })

  it.each([
    [400, 'Datos inválidos'],
    [401, 'La sesión no es válida'],
    [403, 'No tiene permiso'],
    [422, 'No se comprobó la conexión'],
    [503, 'Servicio no disponible'],
  ])('explains the answer %i', async (status, title) => {
    await open({ [TEST]: { status } })
    await press('Probar conexión')
    expect(await screen.findByRole('alert')).toHaveTextContent(title)
  })

  it.each([
    ['ADDRESS_NOT_ALLOWED', 'La dirección no está permitida. Use https.'],
    ['SECRET_REQUIRED', 'Escriba el secreto del cliente.'],
    ['UNREACHABLE', 'No se pudo conectar con Keycloak.'],
    ['REALM_NOT_FOUND', 'El realm no existe.'],
    ['PUBLIC_ADDRESS_MISMATCH', 'La dirección pública no es la que Keycloak tiene configurada.'],
    ['CLIENT_REJECTED', 'El identificador del cliente o el secreto no son correctos.'],
    ['MISSING_PERMISSIONS', 'El cliente no tiene permiso para administrar usuarios (manage-users).'],
    ['CALLBACK_NOT_ALLOWED', 'no tiene registrada la dirección de retorno.'],
  ])('says why the configuration does not work: %s', async (reason, text) => {
    await open({ [TEST]: { status: 422, body: { reason } } })
    await press('Probar conexión')
    expect(await screen.findByRole('alert')).toHaveTextContent(text)
  })

  it('asks before saving a change that leaves accounts without access', async () => {
    const { sent } = await open({ [SAVE]: [{ status: 409, body: { accountsThatStopWorking: 3 } }, { status: 204 }] })
    await userEvent.type(field('Realm'), '-2')
    await press('Guardar configuración')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '3 cuentas dejarán de poder ingresar con Keycloak.¿Guardar de todos modos?',
    )

    await press('Guardar de todos modos')
    expect(await screen.findByText('Configuración de Keycloak guardada')).toBeInTheDocument()
    expect(sent(SAVE)).toEqual([
      { ...SAVED, realm: 'mentora-2' },
      { ...SAVED, realm: 'mentora-2', confirmAccountsThatStopWorking: true },
    ])
  })

  it('keeps the reason of a risky change as a note', async () => {
    const { sent } = await open({
      [SAVE]: [{ status: 409, body: { accountsThatStopWorking: 3 } }, { status: 204 }],
      [NOTE]: { status: 204 },
    })
    await userEvent.type(field('Realm'), '-2')
    await press('Guardar configuración')
    await userEvent.type(await screen.findByLabelText(/^Motivo/), ' Traslado de servidor ')
    await press('Guardar de todos modos')

    await vi.waitFor(() => expect(sent(NOTE)).toEqual([{ note: 'Traslado de servidor' }]))
    await vi.waitFor(() => expect(sent(HISTORY)).toHaveLength(2))
  })

  it('does not lose a reason that was not saved', async () => {
    await open({
      [SAVE]: [{ status: 409, body: { accountsThatStopWorking: 3 } }, { status: 204 }],
      [NOTE]: { status: 503 },
    })
    await userEvent.type(field('Realm'), '-2')
    await press('Guardar configuración')
    await userEvent.type(await screen.findByLabelText(/^Motivo/), 'Traslado')
    await press('Guardar de todos modos')

    expect(await screen.findByText('El cambio se hizo, pero no se guardó el motivo')).toBeInTheDocument()
    expect(screen.getByText('Traslado')).toBeInTheDocument()
  })

  it('takes earlier values from the history without saving them', async () => {
    const entry = {
      id: '1',
      at: '2026-01-01T10:00:00Z',
      authorId: 'a',
      action: 'KEYCLOAK_SAVED',
      changes: [{ field: 'realm', before: 'anterior', after: 'mentora' }],
    }
    const { sent } = await open({ [HISTORY]: { status: 200, body: { entries: [entry] } } })
    await userEvent.click(await screen.findByRole('button', { name: 'Usar los valores anteriores' }))

    expect(field('Realm')).toHaveValue('anterior')
    expect(screen.getByRole('alert')).toHaveTextContent('Todavía no se guardó nada.')
    expect(sent(SAVE)).toEqual([])
  })

  it('saves nothing when the person does not accept', async () => {
    const { sent } = await open({ [SAVE]: { status: 409, body: { accountsThatStopWorking: 1 } } })
    await userEvent.type(field('Realm'), '-2')
    await press('Guardar configuración')
    expect(await screen.findByRole('alert')).toHaveTextContent('1 cuenta dejará de poder ingresar')
    await press('Cancelar')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(sent(SAVE)).toHaveLength(1)
  })

  it('goes back to the original configuration and loads the section again', async () => {
    const { sent } = await open({ [READ]: [{ status: 200, body: SAVED }, { status: 404 }], [RESTORE]: { status: 204 } })
    await press('Volver a la configuración original')

    expect(await screen.findByText('Se volvió a la configuración original')).toBeInTheDocument()
    expect(field('Dirección interna')).toHaveValue('')
    expect(sent(RESTORE)).toEqual([undefined])
  })

  it('asks before going back when accounts would lose access', async () => {
    const { sent } = await open({
      [READ]: [{ status: 200, body: SAVED }, { status: 404 }],
      [RESTORE]: { status: 409, body: { accountsThatStopWorking: 2 } },
      [CONFIRMED_RESTORE]: { status: 204 },
    })
    await press('Volver a la configuración original')
    expect(await screen.findByRole('alert')).toHaveTextContent('2 cuentas dejarán de poder ingresar')

    await press('Volver de todos modos')
    expect(await screen.findByText('Se volvió a la configuración original')).toBeInTheDocument()
    expect(sent(CONFIRMED_RESTORE)).toHaveLength(1)
  })

  it('asks for the secret again only when the internal address changes', async () => {
    const { sent } = await open({ [TEST]: { status: 204 } })
    await userEvent.type(field('Dirección interna'), '/')
    await press('Probar conexión')
    expect(await screen.findByText('Conexión comprobada')).toBeInTheDocument()
    expect(sent(TEST)).toEqual([SAVED])

    await userEvent.clear(field('Dirección interna'))
    await userEvent.type(field('Dirección interna'), 'https://sso.example.com')
    await press('Probar conexión')
    expect(screen.getByText('Escriba el secreto del cliente.')).toBeInTheDocument()
    expect(sent(TEST)).toHaveLength(1)
  })

  it('offers to load again when the configuration cannot be read', async () => {
    const { api } = createFakeApi({
      [PROVIDERS]: WITH_PROVIDER,
      [HISTORY]: NO_HISTORY,
      [READ]: [{ status: 503 }, { status: 200, body: SAVED }],
    })
    await renderSignedIn(PAGE, { api })
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByLabelText('Dirección interna')).toHaveValue(SAVED.baseUrl)
  })

  it('is not offered to a role other than the administrator', async () => {
    const { api, fetcher } = createFakeApi()
    await renderSignedIn(PAGE, { api, roles: ['DOC'] })
    expect(screen.queryByLabelText('Dirección interna')).not.toBeInTheDocument()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('names the provider in the page and in the breadcrumbs, as the last level', async () => {
    await open()
    expect(screen.getByRole('heading', { name: PROVIDER.name })).toBeInTheDocument()
    // The connection is a tab that the Keycloak type adds under the sheet that every method has.
    expect(screen.getByRole('tab', { name: 'Conexión con Keycloak', selected: true })).toBeInTheDocument()
    expect(screen.getByRole('tabpanel', { name: 'Conexión con Keycloak' })).toContainElement(field('Dirección interna'))
    const crumbs = screen.getByRole('navigation', { name: 'Ruta de navegación' })
    expect(within(crumbs).getByRole('link', { name: 'Métodos de acceso' })).toHaveAttribute('href', '/settings/access-methods')
    expect(within(crumbs).getByText(PROVIDER.name).closest('[aria-current="page"]')).not.toBeNull()
  })

  const OTHER = { id: 'b2222222-2222-4222-8222-222222222222', kind: 'OIDC', name: 'Google', enabled: false, available: true }

  it('says when the provider does not exist', async () => {
    const fake = createFakeApi({ [PROVIDERS]: { status: 200, body: { providers: [OTHER] } } })
    await renderSignedIn(PAGE, { api: fake.api })
    expect(await screen.findByText('Método de acceso no encontrado')).toBeInTheDocument()
  })

  it('shows only the page that every method has when the type has no settings of its own', async () => {
    const fake = createFakeApi({ [PROVIDERS]: { status: 200, body: { providers: [OTHER] } } })
    await renderSignedIn(`/settings/access-methods/${OTHER.id}`, { api: fake.api })
    expect(await screen.findByRole('heading', { name: OTHER.name })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Conexión con Keycloak' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Dirección interna')).not.toBeInTheDocument()
    expect(fake.sent(`GET ${CONNECTION}`)).toHaveLength(0)
  })
})
