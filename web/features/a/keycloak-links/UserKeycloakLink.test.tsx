import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const USER = 'a1111111-1111-4111-8111-111111111111'
const LINK = `/v1/users/${USER}/keycloak-account`
const READ = `GET ${LINK}`
const SAVE = `PUT ${LINK}`
const REMOVE = `DELETE ${LINK}`
const SEARCH = 'GET /v1/keycloak-accounts?query=ana%40example.com'
const HISTORY = `GET /v1/users/${USER}/history`

const FREE = { subject: 'kc-1', username: 'ana', email: 'ana@example.com', firstName: 'Ana', lastName: 'López' }
const TAKEN = { subject: 'kc-2', username: 'ana2', linkedUserId: 'b2222222-2222-4222-8222-222222222222' }
const LINKED = { status: 200, body: { subject: 'kc-0', found: true, username: 'anterior' } }
const PEOPLE = [{ userId: USER, username: 'alopez', name: 'Ana López', roles: [], method: 'LOCAL', active: true }]

/** The notice of the dialog: the page behind it may have its own. */
const notice = () => within(screen.getByRole('dialog', { name: 'Enlazar con Keycloak' })).getByRole('alert')

const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))

/** Opens the user and the dialog of the action "Enlazar con Keycloak", in the menu of actions. */
async function open(routes: Parameters<typeof createFakeApi>[0] = {}) {
  const fake = createFakeApi({
    'GET /v1/users': { status: 200, body: { users: PEOPLE } },
    [`GET /v1/users/${USER}/roles`]: { status: 200, body: { userId: USER, roles: [] } },
    'GET /v1/roles': { status: 200, body: { roles: [] } },
    [READ]: { status: 404 },
    [SEARCH]: { status: 200, body: { accounts: [FREE, TAKEN] } },
    [HISTORY]: { status: 200, body: { entries: [] } },
    ...routes,
  })
  await renderSignedIn(`/users/${USER}`, { api: fake.api })
  await userEvent.click(await screen.findByRole('button', { name: 'Acciones' }))
  await userEvent.click(screen.getByRole('menuitem', { name: 'Enlazar con Keycloak' }))
  return fake
}

async function choose() {
  await userEvent.type(await screen.findByLabelText('Cuenta de Keycloak'), 'ana@example.com')
  await press('Buscar cuenta')
  await userEvent.click(await screen.findByRole('button', { name: 'Elegir ana' }))
}

describe('linking a user with an account of Keycloak, from the user', () => {
  it('opens in a dialog from the button of the user, and links after confirming', async () => {
    const { sent } = await open({ [SAVE]: { status: 204 } })
    expect(screen.getByRole('dialog', { name: 'Enlazar con Keycloak' })).toBeInTheDocument()
    expect(await screen.findByText('No tiene ninguna cuenta de Keycloak enlazada.')).toBeInTheDocument()
    await choose()

    expect(screen.getByRole('button', { name: 'Elegir ana2' })).toBeDisabled()
    expect(screen.getByText('Ya está enlazada con otro usuario.')).toBeInTheDocument()
    expect(notice()).toHaveTextContent('Va a enlazar a alopez con la cuenta ana.')
    expect(screen.queryByText(/se cierran sus sesiones/)).not.toBeInTheDocument()
    expect(sent(SAVE)).toEqual([])

    await press('Enlazar cuentas')
    expect(await screen.findByText('Cuentas enlazadas')).toBeInTheDocument()
    expect(sent(SAVE)).toEqual([{ subject: 'kc-1' }])
    await vi.waitFor(() => expect(sent(HISTORY)).toHaveLength(2))
  })

  it('warns that replacing a link closes the sessions', async () => {
    await open({ [READ]: LINKED })
    expect(await screen.findByText('anterior')).toBeInTheDocument()
    await choose()
    expect(notice()).toHaveTextContent('Ya tiene otro enlace: se reemplaza y se cierran sus sesiones.')
  })

  it('says that the linked account no longer exists', async () => {
    await open({ [READ]: { status: 200, body: { subject: 'kc-0', found: false } } })
    expect(await screen.findByText('Esta cuenta ya no existe en el Keycloak actual')).toBeInTheDocument()
  })

  it('removes a link only after confirming', async () => {
    const { sent } = await open({ [READ]: [LINKED, LINKED, { status: 404 }], [REMOVE]: { status: 204 } })
    await userEvent.click(await screen.findByRole('button', { name: 'Quitar enlace' }))
    expect(notice()).toHaveTextContent('Se cerrarán las sesiones de alopez')
    expect(sent(REMOVE)).toEqual([])

    await press('Sí, quitar el enlace')
    expect(await screen.findByText('Enlace quitado')).toBeInTheDocument()
    expect(await screen.findByText('No tiene ninguna cuenta de Keycloak enlazada.')).toBeInTheDocument()
    expect(sent(REMOVE)).toHaveLength(1)
  })

  it.each([
    [404, 'USER_NOT_FOUND', 'Su institución no tiene ese usuario.'],
    [404, 'ACCOUNT_NOT_FOUND', 'Keycloak ya no tiene esa cuenta. Búsquela de nuevo.'],
    [409, 'ACCOUNT_IN_USE', 'La cuenta ya está enlazada con otro usuario.'],
  ])('explains why it was not linked: %i %s', async (status, reason, text) => {
    await open({ [SAVE]: { status, body: { reason } } })
    await choose()
    await press('Enlazar cuentas')
    await screen.findByText(text)
    expect(notice()).toHaveTextContent(text)
  })

  it('closes the dialog and goes back to the user', async () => {
    await open()
    await press('Listo')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
