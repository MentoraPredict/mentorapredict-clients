import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const USER = 'a1111111-1111-4111-8111-111111111111'
const LINK = `/v1/users/${USER}/keycloak-account`
const FIND = 'GET /v1/users?username=alopez'
const READ = `GET ${LINK}`
const SAVE = `PUT ${LINK}`
const REMOVE = `DELETE ${LINK}`
const SEARCH = 'GET /v1/keycloak-accounts?query=ana%40example.com'
const HISTORY = `GET /v1/users/${USER}/history`

const FREE = { subject: 'kc-1', username: 'ana', email: 'ana@example.com', firstName: 'Ana', lastName: 'López' }
const TAKEN = { subject: 'kc-2', username: 'ana2', linkedUserId: 'b2222222-2222-4222-8222-222222222222' }
const LINKED = { status: 200, body: { subject: 'kc-0', found: true, username: 'anterior' } }

const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))

async function open(routes: Parameters<typeof createFakeApi>[0] = {}, user = 'alopez') {
  const fake = createFakeApi({
    [FIND]: { status: 200, body: { userId: USER } },
    [READ]: { status: 404 },
    [SEARCH]: { status: 200, body: { accounts: [FREE, TAKEN] } },
    [HISTORY]: { status: 200, body: { entries: [] } },
    ...routes,
  })
  await renderSignedIn('/usuarios/enlazar-keycloak', { api: fake.api })
  await userEvent.type(await screen.findByLabelText('Usuario'), user)
  await press('Elegir usuario')
  return fake
}

async function choose() {
  await userEvent.type(await screen.findByLabelText('Cuenta de Keycloak'), 'ana@example.com')
  await press('Buscar cuenta')
  await userEvent.click(await screen.findByRole('button', { name: 'Elegir ana' }))
}

describe('linking users with accounts of Keycloak', () => {
  it('links a user found by the local name, after confirming', async () => {
    const { sent } = await open({ [SAVE]: { status: 204 } })
    expect(await screen.findByText('No tiene ninguna cuenta de Keycloak enlazada.')).toBeInTheDocument()
    await choose()

    expect(screen.getByRole('button', { name: 'Elegir ana2' })).toBeDisabled()
    expect(screen.getByText('Ya está enlazada con otro usuario.')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Va a enlazar a alopez con la cuenta ana.')
    expect(screen.queryByText(/se cierran sus sesiones/)).not.toBeInTheDocument()
    expect(sent(SAVE)).toEqual([])

    await press('Enlazar cuentas')
    expect(await screen.findByText('Cuentas enlazadas')).toBeInTheDocument()
    expect(sent(SAVE)).toEqual([{ subject: 'kc-1' }])
    await vi.waitFor(() => expect(sent(HISTORY)).toHaveLength(2))
  })

  it('takes an identifier and warns that replacing a link closes the sessions', async () => {
    const { sent } = await open({ [READ]: LINKED }, USER)
    expect(await screen.findByText('anterior')).toBeInTheDocument()
    expect(sent(FIND)).toEqual([])
    await choose()
    expect(screen.getByRole('alert')).toHaveTextContent('Ya tiene otro enlace: se reemplaza y se cierran sus sesiones.')
  })

  it('says that the linked account no longer exists', async () => {
    await open({ [READ]: { status: 200, body: { subject: 'kc-0', found: false } } })
    expect(await screen.findByText('Esta cuenta ya no existe en el Keycloak actual')).toBeInTheDocument()
  })

  it('removes a link only after confirming', async () => {
    const { sent } = await open({ [READ]: [LINKED, { status: 404 }], [REMOVE]: { status: 204 } })
    await userEvent.click(await screen.findByRole('button', { name: 'Quitar enlace' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Se cerrarán las sesiones de alopez')
    expect(sent(REMOVE)).toEqual([])

    await press('Sí, quitar el enlace')
    expect(await screen.findByText('Enlace quitado')).toBeInTheDocument()
    expect(await screen.findByText('No tiene ninguna cuenta de Keycloak enlazada.')).toBeInTheDocument()
    expect(sent(REMOVE)).toHaveLength(1)
  })

  it.each([
    [404, 'USER_NOT_FOUND', 'Su institución no tiene ese usuario.'],
    [404, 'ACCOUNT_NOT_FOUND', 'Keycloak ya no tiene esa cuenta.'],
    [409, 'ACCOUNT_IN_USE', 'La cuenta ya está enlazada con otro usuario.'],
  ])('explains why it was not linked: %i %s', async (status, reason, text) => {
    await open({ [SAVE]: { status, body: { reason } } })
    await choose()
    await press('Enlazar cuentas')
    expect(await screen.findByRole('alert')).toHaveTextContent(text)
  })

  it('says when there is no local user with that name', async () => {
    await open({ [FIND]: { status: 404 } })
    expect(await screen.findByRole('alert')).toHaveTextContent('No hay un usuario local con ese nombre.')
    expect(screen.queryByText('Historial y notas')).not.toBeInTheDocument()
  })
})
