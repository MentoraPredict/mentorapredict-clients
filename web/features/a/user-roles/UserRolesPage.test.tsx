import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const USER = '99999999-8888-4777-8666-555555555555'
const CUSTOM = {
  id: '3f0c1c52-6a52-4a52-9a3b-0f3a5c1a2b77',
  name: 'Apoyo de secretaría',
  token: 'CUSTOM:3f0c1c52-6a52-4a52-9a3b-0f3a5c1a2b77',
  permissions: ['idn.account.create'],
}
const READ = `GET /v1/users/${USER}/roles`
const ASSIGN = `PUT /v1/users/${USER}/roles/${encodeURIComponent(CUSTOM.token)}`
const REMOVE = `DELETE /v1/users/${USER}/roles/DOC`

const answer = (...roles: string[]) => ({ status: 200, body: { userId: USER, roles } })

async function lookUp(routes: Parameters<typeof createFakeApi>[0] = {}) {
  const fake = createFakeApi({ [READ]: answer('DOC'), 'GET /v1/roles': { status: 200, body: { roles: [CUSTOM] } }, ...routes })
  await renderSignedIn('/usuarios/asignar-roles', { api: fake.api })
  await userEvent.type(await screen.findByLabelText('Identificador de la cuenta'), USER)
  await userEvent.click(screen.getByRole('button', { name: 'Consultar' }))
  return fake
}

const assigned = () => screen.getByRole('region', { name: 'Roles asignados' })

describe('roles of a user', () => {
  it('warns that the assignments do not change the sign-in yet', async () => {
    await lookUp()
    expect(screen.getByText('Estas asignaciones todavía no cambian el ingreso')).toBeInTheDocument()
  })

  it('assigns a custom role by its code and shows its name', async () => {
    const { sent } = await lookUp({ [ASSIGN]: answer(CUSTOM.token, 'DOC') })
    const select = await screen.findByLabelText('Rol')
    // A role that the user already has is not offered again.
    expect(within(select).queryByRole('option', { name: 'Docente' })).not.toBeInTheDocument()

    await userEvent.selectOptions(select, CUSTOM.token)
    await userEvent.click(screen.getByRole('button', { name: 'Asignar rol' }))

    expect(await screen.findByText(`Rol “${CUSTOM.name}” asignado`)).toBeInTheDocument()
    expect(within(assigned()).getByText(CUSTOM.name)).toBeInTheDocument()
    expect(sent(ASSIGN)).toHaveLength(1)
  })

  it('asks for confirmation before removing a role, because it closes the sessions', async () => {
    const { sent } = await lookUp({ [REMOVE]: answer() })
    await userEvent.click(await screen.findByRole('button', { name: 'Retirar Docente' }))

    expect(screen.getByRole('alert')).toHaveTextContent('se cierran todas las sesiones')
    expect(sent(REMOVE)).toHaveLength(0)

    await userEvent.click(screen.getByRole('button', { name: 'Retirar el rol' }))
    expect(await screen.findByText('Rol “Docente” retirado')).toBeInTheDocument()
    expect(screen.getByText(/no tiene roles asignados/)).toBeInTheDocument()
  })

  it('keeps the role when the removal could not be completed, and repeats it', async () => {
    const { sent } = await lookUp({ [REMOVE]: [{ status: 503 }, answer()] })
    await userEvent.click(await screen.findByRole('button', { name: 'Retirar Docente' }))
    await userEvent.click(screen.getByRole('button', { name: 'Retirar el rol' }))

    expect(await screen.findByText('No se pudo retirar el rol')).toBeInTheDocument()
    expect(within(assigned()).getByText('Docente')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Repetir la solicitud' }))
    expect(await screen.findByText('Rol “Docente” retirado')).toBeInTheDocument()
    expect(sent(REMOVE)).toHaveLength(2)
  })

  it('says when the institution does not have the user', async () => {
    await lookUp({ [READ]: { status: 404 } })
    expect(await screen.findByText('Usuario no encontrado')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Asignar rol' })).not.toBeInTheDocument()
  })

  it('hides the roles when the identifier changes', async () => {
    await lookUp()
    await screen.findByRole('button', { name: 'Retirar Docente' })
    await userEvent.type(screen.getByLabelText('Identificador de la cuenta'), '1')
    expect(screen.queryByRole('button', { name: 'Retirar Docente' })).not.toBeInTheDocument()
  })
})
