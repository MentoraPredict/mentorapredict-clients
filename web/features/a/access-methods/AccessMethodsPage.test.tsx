import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const READ = 'GET /v1/access-providers'
const ADD = 'POST /v1/access-providers'
const SAVE = 'PUT /v1/access-providers'
const BASE = '/settings/access-methods'

const OWN = { id: 'a1111111-1111-4111-8111-111111111111', kind: 'KEYCLOAK', name: 'Cuentas propias', enabled: true, available: true }
const GOOGLE = { id: 'b2222222-2222-4222-8222-222222222222', kind: 'OIDC', name: 'Google', enabled: false, available: true }
const DIRECTORY = { id: 'c3333333-3333-4333-8333-333333333333', kind: 'ACTIVE_DIRECTORY', name: 'Directorio', enabled: false, available: false }
const MICROSOFT = { id: 'd4444444-4444-4444-8444-444444444444', kind: 'OIDC', name: 'Microsoft', enabled: false, available: true }
const configured = { providers: [OWN, GOOGLE, DIRECTORY] }

/** The history of a method: every type has one, so every page asks for it. */
const historyOf = (provider: { id: string }) => `GET /v1/access-providers/${provider.id}/history`
const NO_HISTORY = { status: 200, body: { entries: [] } }

const table = () => screen.getByRole('table', { name: /Métodos de acceso/ })
const rows = () => within(table()).getAllByRole('row').slice(1) as HTMLTableRowElement[]
/** The text of the name column, in the order of the table. */
const names = () => rows().map((row) => row.cells[0]?.textContent)
const strip = () => screen.getByRole('navigation', { name: 'Ruta de navegación' }).parentElement!
/** Turning a method on or off is an action of the menu "Acciones", as in the page of a user. */
const action = async (name: RegExp) => {
  await userEvent.click(screen.getByRole('button', { name: 'Acciones' }))
  await userEvent.click(screen.getByRole('menuitem', { name }))
}
const turnOn = () => action(/^Activar/)
const turnOff = () => action(/^Desactivar/)
const position = () => screen.getByLabelText('Posición')
const save = () => userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))

async function openList(routes: Parameters<typeof createFakeApi>[0] = {}) {
  const fake = createFakeApi({ [READ]: { status: 200, body: configured }, ...routes })
  await renderSignedIn(BASE, { api: fake.api })
  await screen.findByRole('table', { name: /Métodos de acceso/ })
  return fake
}

async function openMethod(provider: { id: string; name: string }, routes: Parameters<typeof createFakeApi>[0] = {}) {
  const fake = createFakeApi({ [READ]: { status: 200, body: configured }, [historyOf(provider)]: NO_HISTORY, ...routes })
  await renderSignedIn(`${BASE}/${provider.id}`, { api: fake.api })
  await screen.findByRole('heading', { name: provider.name })
  return fake
}

describe('access methods, in a table like the others', () => {
  it('lists them in the order they are offered, with the type and the state in bubbles', async () => {
    await openList()
    expect(names()).toEqual(['Cuentas propias', 'Google', 'Directorio'])
    expect(within(rows()[0]!).getByText('Keycloak')).toBeInTheDocument()
    expect(within(rows()[0]!).getByText('Activo')).toBeInTheDocument()
    expect(within(rows()[1]!).getByText('OpenID Connect')).toBeInTheDocument()
    expect(within(rows()[1]!).getByText('Inactivo')).toBeInTheDocument()
    expect(within(rows()[2]!).getByText('Active Directory')).toBeInTheDocument()
    expect(within(rows()[2]!).getByText('No disponible')).toBeInTheDocument()
    // The position is a number: it is changed in the page of the method.
    expect(rows().map((row) => row.cells[3]?.textContent)).toEqual(['1', '2', '3'])
  })

  it('has nothing to turn on or move in the table: no switches, no arrows, no gear', async () => {
    await openList()
    expect(within(table()).queryByRole('checkbox')).not.toBeInTheDocument()
    // The only buttons are the ones that order a column.
    expect(within(table()).queryAllByRole('button').filter((button) => !button.closest('th'))).toEqual([])
    expect(screen.queryByRole('link', { name: /^Configurar / })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Conexión con Keycloak' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
  })

  it('puts the "?" in front of the breadcrumbs and "Nuevo método" under them, as the other lists', async () => {
    await openList()
    const crumbs = screen.getByRole('navigation', { name: 'Ruta de navegación' })
    expect(within(strip()).getByRole('button', { name: 'Ayuda sobre esta pantalla' })).toBeInTheDocument()
    const create = screen.getByRole('link', { name: 'Nuevo método' })
    expect(create).toHaveAttribute('href', `${BASE}/new`)
    expect(strip()).not.toContainElement(create)
    expect(crumbs.compareDocumentPosition(create) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(create.compareDocumentPosition(table()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Métodos de acceso', level: 1 })).toHaveClass('sr-only')
  })

  it('makes the whole row a link to its method, whatever its type', async () => {
    await openList()
    for (const provider of [OWN, GOOGLE, DIRECTORY]) {
      expect(within(table()).getByRole('link', { name: provider.name })).toHaveAttribute('href', `${BASE}/${provider.id}`)
    }
  })

  it('searches by name or by type', async () => {
    await openList()
    await userEvent.type(screen.getByRole('combobox', { name: 'Buscar' }), 'goog{Enter}')
    expect(names()).toEqual(['Google'])
  })

  it('does not offer more when the institution has the most methods', async () => {
    const many = Array.from({ length: 20 }, (_, index) => ({ ...GOOGLE, id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`, name: `Método ${index + 1}` }))
    await openList({ [READ]: { status: 200, body: { providers: many } } })
    expect(screen.queryByRole('link', { name: 'Nuevo método' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nuevo método' })).toBeDisabled()
    expect(screen.getByText('La institución alcanzó el máximo de 20 métodos.')).toBeInTheDocument()
  })

  it('offers to load again when the first load fails', async () => {
    const { api } = createFakeApi({ [READ]: [{ status: 503 }, { status: 200, body: configured }] })
    await renderSignedIn(BASE, { api })
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('table', { name: /Métodos de acceso/ })).toBeInTheDocument()
  })
})

describe('the page that every access method has', () => {
  it('opens from the row, with the type and the state in bubbles and the same fields for any type', async () => {
    await openList({ [historyOf(GOOGLE)]: NO_HISTORY })
    await userEvent.click(within(table()).getByRole('link', { name: 'Google' }))
    expect(await screen.findByRole('heading', { name: 'Google' })).toBeInTheDocument()

    // The type and the state appear once each, as bubbles in the sheet.
    expect(screen.getAllByText('OpenID Connect')).toHaveLength(1)
    expect(screen.getAllByText('Inactivo')).toHaveLength(1)
    // There is no button for it in the sheet: it is in the menu of actions.
    expect(screen.queryByRole('button', { name: /^(Activar|Desactivar)$/ })).not.toBeInTheDocument()
    expect(position()).toHaveValue('1')
    // The breadcrumbs end in the method.
    const crumbs = screen.getByRole('navigation', { name: 'Ruta de navegación' })
    expect(within(crumbs).getByRole('link', { name: 'Métodos de acceso' })).toHaveAttribute('href', BASE)
    expect(within(crumbs).getByText('Google').closest('[aria-current="page"]')).not.toBeNull()
    // A type with no settings of its own adds no tabs under the sheet.
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
  })

  it('turns the method on and saves every provider, keeping the order', async () => {
    const final = { providers: [OWN, { ...GOOGLE, enabled: true }, DIRECTORY] }
    const { sent } = await openMethod(GOOGLE, { [SAVE]: { status: 200, body: final } })
    await turnOn()
    await save()

    expect(await screen.findByText('Configuración guardada')).toBeInTheDocument()
    expect(sent(SAVE)).toEqual([
      {
        keepLocalAccounts: false,
        providers: [
          { id: OWN.id, enabled: true },
          { id: GOOGLE.id, enabled: true },
          { id: DIRECTORY.id, enabled: false },
        ],
      },
    ])
    expect(screen.getByText('Activo')).toBeInTheDocument()
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
  })

  it('changes the position and sends the new order', async () => {
    const { sent } = await openMethod(GOOGLE, { [SAVE]: { status: 200, body: { providers: [GOOGLE, OWN, DIRECTORY] } } })
    await userEvent.selectOptions(position(), '0')
    await save()

    expect(await screen.findByText('Configuración guardada')).toBeInTheDocument()
    expect(sent(SAVE)).toEqual([
      {
        keepLocalAccounts: false,
        providers: [
          { id: GOOGLE.id, enabled: false },
          { id: OWN.id, enabled: true },
          { id: DIRECTORY.id, enabled: false },
        ],
      },
    ])
    expect(position()).toHaveValue('0')
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
  })

  it('has a history, whatever its type, and reads it again after a change', async () => {
    const earlier = { id: 'h1', at: new Date().toISOString(), authorId: 'u1', authorName: 'María López', changes: [], note: 'Pendiente de configurar' }
    const change = { id: 'h2', at: new Date().toISOString(), authorId: 'u1', authorName: 'María López', action: 'PROVIDER_UPDATED', changes: [{ field: 'enabled', before: 'Inactivo', after: 'Activo' }] }
    const { sent } = await openMethod(GOOGLE, {
      [historyOf(GOOGLE)]: [{ status: 200, body: { entries: [earlier] } }, { status: 200, body: { entries: [change, earlier] } }],
      [SAVE]: { status: 200, body: { providers: [OWN, { ...GOOGLE, enabled: true }, DIRECTORY] } },
    })
    expect(await screen.findByText('Pendiente de configurar')).toBeInTheDocument()
    await turnOn()
    await save()
    expect(await screen.findByText('Cambió el método de acceso')).toBeInTheDocument()
    expect(sent(historyOf(GOOGLE))).toHaveLength(2)
  })

  it('shows "Guardar" and "Descartar" only with changes, in front of the breadcrumbs', async () => {
    await openMethod(GOOGLE)
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
    await turnOn()
    expect(within(strip()).getByRole('button', { name: 'Guardar' })).toBeInTheDocument()
    await userEvent.click(within(strip()).getByRole('button', { name: 'Descartar' }))
    expect(screen.getByText('Inactivo')).toBeInTheDocument()
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
  })

  it('does not let a method that is not available be turned on', async () => {
    await openMethod(DIRECTORY)
    expect(screen.getByText('No disponible')).toBeInTheDocument()
    await userEvent.click(within(strip()).getByRole('button', { name: 'Acciones' }))
    expect(screen.getByRole('menuitem', { name: /^Activar/ })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText('Todavía no está disponible: no se puede activar.')).toBeInTheDocument()
  })

  it('keeps local accounts when it turns on another method', async () => {
    const local = { id: 'local', kind: 'LOCAL', name: 'Cuentas locales', enabled: true, available: true }
    const { sent } = await openMethod(GOOGLE, {
      [READ]: { status: 200, body: { providers: [local, GOOGLE] } },
      [SAVE]: { status: 200, body: { providers: [local, { ...GOOGLE, enabled: true }] } },
    })
    await turnOn()
    await save()
    expect(await screen.findByText('Configuración guardada')).toBeInTheDocument()
    expect(sent(SAVE)).toEqual([{ keepLocalAccounts: true, providers: [{ id: 'local', enabled: true }, { id: GOOGLE.id, enabled: true }] }])
  })

  it('shows why the last active method cannot be turned off and goes back to what it was', async () => {
    await openMethod(OWN, { [SAVE]: { status: 409, body: { detail: 'At least one access provider must stay active' } } })
    await turnOff()
    await save()

    await screen.findByText(/Debe quedar al menos un proveedor activo\./)
    expect(screen.getAllByRole('alert').map((alert) => alert.textContent).join(' ')).toContain('Se mantiene la configuración anterior.')
    // It went back to what the server had.
    expect(screen.getByText('Activo')).toBeInTheDocument()
  })

  it('offers to load again when the list changed on the server', async () => {
    await openMethod(GOOGLE, { [SAVE]: { status: 400 } })
    await turnOn()
    await save()
    await userEvent.click(await screen.findByRole('button', { name: 'Volver a cargar' }))
    expect(await screen.findByRole('heading', { name: 'Google' })).toBeInTheDocument()
    expect(screen.getByText('Inactivo')).toBeInTheDocument()
  })

  it('says when the method does not exist', async () => {
    const fake = createFakeApi({ [READ]: { status: 200, body: configured } })
    await renderSignedIn(`${BASE}/${MICROSOFT.id}`, { api: fake.api })
    expect(await screen.findByText('Método de acceso no encontrado')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a los métodos de acceso' })).toHaveAttribute('href', BASE)
  })
})

describe('a new method, in the same page', () => {
  async function openNew(routes: Parameters<typeof createFakeApi>[0] = {}) {
    const fake = createFakeApi({ [READ]: { status: 200, body: configured }, ...routes })
    await renderSignedIn(`${BASE}/new`, { api: fake.api })
    await screen.findByLabelText('Nombre')
    return fake
  }
  const create = () => userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

  it('asks for the name and the type, and says that it will be created off and at the end', async () => {
    await openNew()
    expect(screen.getByRole('heading', { name: 'Nuevo método de acceso' })).toBeInTheDocument()
    expect(screen.getByText('Se creará desactivado')).toBeInTheDocument()
    expect(screen.getByText('Al final de la lista')).toBeInTheDocument()
    // "Guardar" and "Descartar" are in front of the breadcrumbs, as on every screen that edits.
    expect(within(strip()).getByRole('button', { name: 'Guardar' })).toBeInTheDocument()
    expect(within(strip()).getByRole('button', { name: 'Descartar' })).toBeInTheDocument()
  })

  it('creates it and opens its page, ready to be configured', async () => {
    const { sent } = await openNew({
      [READ]: [{ status: 200, body: configured }, { status: 200, body: { providers: [OWN, GOOGLE, DIRECTORY, MICROSOFT] } }],
      [ADD]: { status: 201, body: MICROSOFT },
      [historyOf(MICROSOFT)]: NO_HISTORY,
    })
    await userEvent.type(screen.getByLabelText('Nombre'), 'Microsoft')
    await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'SAML')
    await create()

    expect(await screen.findByRole('heading', { name: 'Microsoft' })).toBeInTheDocument()
    expect(sent(ADD)).toEqual([{ kind: 'SAML', name: 'Microsoft' }])
    expect(screen.getByText('Método “Microsoft” creado')).toBeInTheDocument()
    expect(screen.getByText('Inactivo')).toBeInTheDocument()
    expect(position()).toHaveValue('3')
  })

  it('points out an empty name only after trying, and sends nothing', async () => {
    const { sent } = await openNew({ [ADD]: { status: 201, body: MICROSOFT } })
    expect(screen.queryByText('Escriba el nombre del método.')).not.toBeInTheDocument()
    await create()
    expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription('Escriba el nombre del método.')
    expect(sent(ADD)).toHaveLength(0)
  })

  it('shows why it was not added and keeps what was written', async () => {
    await openNew({ [ADD]: { status: 409, body: { detail: 'The institution has a provider with that name' } } })
    await userEvent.type(screen.getByLabelText('Nombre'), 'Google')
    await create()

    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe un proveedor con ese nombre.')
    expect(screen.getByLabelText('Nombre')).toHaveValue('Google')
  })

  it('does not offer the form when the institution has the most methods', async () => {
    const many = Array.from({ length: 20 }, (_, index) => ({ ...GOOGLE, id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`, name: `Método ${index + 1}` }))
    const fake = createFakeApi({ [READ]: { status: 200, body: { providers: many } } })
    await renderSignedIn(`${BASE}/new`, { api: fake.api })
    expect(await screen.findByText('No se pueden añadir más métodos')).toBeInTheDocument()
    expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument()
  })
})
