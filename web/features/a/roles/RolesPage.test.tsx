import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const catalogue = { permissions: ['att.attendance.read', 'idn.account.create'] }
const ROLE = {
  id: '3f0c1c52-6a52-4a52-9a3b-0f3a5c1a2b77',
  name: 'Apoyo de secretaría',
  token: 'CUSTOM:3f0c1c52-6a52-4a52-9a3b-0f3a5c1a2b77',
  permissions: ['idn.account.create'],
}
const CREATE = 'POST /v1/roles'

async function open(create: Parameters<typeof createFakeApi>[0] = {}) {
  const fake = createFakeApi({
    'GET /v1/roles': { status: 200, body: { roles: [] } },
    'GET /v1/permissions': { status: 200, body: catalogue },
    ...create,
  })
  await renderSignedIn('/usuarios/roles', { api: fake.api })
  await screen.findByText('Aún no hay roles personalizados.')
  return fake
}

async function fillAndSave() {
  await userEvent.type(screen.getByLabelText('Nombre del rol'), ROLE.name)
  await userEvent.click(screen.getByRole('checkbox', { name: /Crear cuentas/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Guardar rol' }))
}

describe('custom roles', () => {
  it('offers only the permissions of the catalogue and adds the new role to the list', async () => {
    const { sent } = await open({ [CREATE]: { status: 201, body: ROLE } })
    expect(screen.getAllByRole('checkbox')).toHaveLength(catalogue.permissions.length)

    await fillAndSave()

    expect(await screen.findByRole('heading', { name: ROLE.name })).toBeInTheDocument()
    expect(screen.getByText('Crear el rol no se lo concede a nadie.')).toBeInTheDocument()
    expect(sent(CREATE)).toEqual([{ name: ROLE.name, permissions: ['idn.account.create'] }])
  })

  it.each([
    [409, undefined, 'Ya existe un rol con ese nombre'],
    [422, { unknownPermissions: ['idn.account.create'] }, 'idn.account.create'],
    [503, undefined, 'No se confirmó la creación del rol'],
    [403, undefined, 'No tiene permiso'],
  ])('shows the rejection %i without listing the role', async (status, body, text) => {
    await open({ [CREATE]: { status, body } })
    await fillAndSave()

    expect(await screen.findByRole('alert')).toHaveTextContent(text)
    expect(screen.getByText('Aún no hay roles personalizados.')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre del rol')).toHaveValue(ROLE.name)
  })

  it('asks for a name and a permission before sending', async () => {
    const { sent } = await open()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar rol' }))
    expect(screen.getByText('Escriba el nombre del rol.')).toBeInTheDocument()
    expect(screen.getByText('Elija al menos un permiso.')).toBeInTheDocument()
    expect(sent(CREATE)).toEqual([])
  })
})
