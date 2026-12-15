import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const USERS = [
  { userId: '1', username: 'mlopez', name: 'María López', email: 'maria@ue.ec', roles: ['ADM', 'DOC'], method: 'KEYCLOAK', active: true },
  { userId: '2', username: 'jperez', name: 'José Pérez', roles: ['EST'], method: 'LOCAL', active: false },
  { userId: '3', username: 'amora', name: 'Ana Mora', roles: [], method: 'LOCAL', active: true },
]

async function open(users = USERS) {
  const fake = createFakeApi({ 'GET /v1/users': { status: 200, body: { users } } })
  await renderSignedIn('/users', { api: fake.api })
  await screen.findByRole('table', { name: 'Usuarios de la institución' })
  return fake
}

const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1)

describe('users of the institution', () => {
  it('lists them with their roles, access method and state', async () => {
    await open()
    expect(rows()).toHaveLength(3)
    const maria = rows().find((row) => row.textContent?.includes('María López'))!
    expect(within(maria).getByRole('list', { name: 'Roles de María López' })).toHaveTextContent('Administrador de la instituciónDocente')
    expect(within(maria).getByText('Keycloak')).toBeInTheDocument()
    expect(within(maria).getByText('Activo')).toBeInTheDocument()
    expect(screen.getByText('Sin roles')).toBeInTheDocument()
  })

  it('has a button to create a user, and no separate options for the accounts', async () => {
    await open()
    expect(screen.getByRole('link', { name: 'Nuevo usuario' })).toHaveAttribute('href', '/users/new')
    expect(screen.queryByRole('link', { name: 'Crear cuenta' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Crear cuenta local' })).not.toBeInTheDocument()
  })

  it('puts the search and the "?" in front of the breadcrumbs, and the button to create under them', async () => {
    await open()
    const crumbs = screen.getByRole('navigation', { name: 'Ruta de navegación' })
    const strip = crumbs.parentElement!
    expect(within(strip).getByRole('search')).toBeInTheDocument()
    expect(within(strip).getByRole('button', { name: 'Ayuda sobre esta pantalla' })).toBeInTheDocument()

    const create = screen.getByRole('link', { name: 'Nuevo usuario' })
    expect(strip).not.toContainElement(create)
    expect(screen.getByRole('table')).not.toContainElement(create)
    expect(crumbs.compareDocumentPosition(create) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(create.compareDocumentPosition(screen.getByRole('table')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // The title is the last breadcrumb, so the screen does not repeat it for the eyes.
    expect(screen.getByRole('heading', { name: 'Usuarios', level: 1 })).toHaveClass('sr-only')
  })

  it('shows only the name in the first column, one line, and the user name can still be searched', async () => {
    await open()
    const table = within(screen.getByRole('table'))
    expect(table.queryByText('mlopez')).not.toBeInTheDocument()
    // The first cell is the box that selects the row; the name is the next one that has text.
    const cells = [...rows().find((row) => row.textContent?.includes('María López'))!.querySelectorAll('td')].map((cell) => cell.textContent)
    expect(cells.find(Boolean)).toBe('María López')
    await userEvent.type(screen.getByRole('combobox', { name: 'Buscar' }), 'jperez{Enter}')
    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toHaveTextContent('José Pérez')
  })

  it('searches, filters and groups as in Odoo', async () => {
    await open()
    await userEvent.type(screen.getByRole('combobox', { name: 'Buscar' }), 'perez{Enter}')
    expect(rows()).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: /^Quitar Todo/ }))

    await userEvent.click(screen.getByRole('button', { name: 'Filtros' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Cuenta local' }))
    expect(rows()).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Agrupar por' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Rol' }))
    expect(screen.getByRole('button', { name: /^Rol: Estudiante/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Rol: Sin valor/ })).toBeInTheDocument()
  })

  it('makes every row one link to the page of that user, and not a second one on the name', async () => {
    await open()
    expect(screen.getByRole('link', { name: 'María López' })).toHaveAttribute('href', '/users/1')
    expect(within(screen.getByRole('table')).getAllByRole('link')).toHaveLength(USERS.length)
    expect(screen.queryByRole('link', { name: 'Revocar sesiones' })).not.toBeInTheDocument()
  })

  it('says it when there is no user', async () => {
    await open([])
    expect(screen.getByText('Aún no hay usuarios en la institución.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Crear el primer usuario' })).toHaveAttribute('href', '/users/new')
  })

  it('finds a user by user name while the service does not list them', async () => {
    const fake = createFakeApi({
      'GET /v1/users': { status: 400 },
      'GET /v1/users?username=nadie': { status: 404 },
    })
    await renderSignedIn('/users', { api: fake.api })
    await userEvent.type(await screen.findByLabelText('Nombre de usuario'), 'nadie')
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(await screen.findByText('Usuario no encontrado')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Nuevo usuario' })).toHaveAttribute('href', '/users/new')
  })

  it('shows the failure of the server', async () => {
    const fake = createFakeApi({ 'GET /v1/users': { status: 503 } })
    await renderSignedIn('/users', { api: fake.api })
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})

describe('actions on several users', () => {
  const pick = (name: string) => userEvent.click(screen.getByRole('checkbox', { name: `Seleccionar ${name}` }))
  const toolbar = () => screen.getByRole('toolbar', { name: 'Acciones sobre la selección' })
  const ROLES = { 'GET /v1/roles': { status: 200, body: { roles: [] } } }
  const rolesOf = (...roles: string[]) => ({ status: 200, body: { userId: 'x', roles } })

  async function openWith(routes: Parameters<typeof createFakeApi>[0] = {}) {
    const fake = createFakeApi({ 'GET /v1/users': { status: 200, body: { users: USERS } }, ...ROLES, ...routes })
    await renderSignedIn('/users', { api: fake.api })
    await screen.findByRole('table', { name: 'Usuarios de la institución' })
    return fake
  }

  it('offers the actions only when somebody is selected', async () => {
    await openWith()
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
    await pick('María López')
    for (const name of ['Asignar rol', 'Revocar sesiones', 'Exportar']) {
      expect(within(toolbar()).getByRole('button', { name })).toBeInTheDocument()
    }
  })

  it('gives a role to the selected people and leaves alone whoever has it already', async () => {
    const fake = await openWith({ 'PUT /v1/users/3/roles/DOC': rolesOf('DOC') })
    await pick('María López')
    await pick('Ana Mora')
    await userEvent.click(within(toolbar()).getByRole('button', { name: 'Asignar rol' }))

    const dialog = await screen.findByRole('dialog', { name: 'Asignar un rol' })
    const confirm = await within(dialog).findByRole('button', { name: 'Asignar el rol' })
    expect(confirm).toBeDisabled()
    await userEvent.selectOptions(within(dialog).getByLabelText('Rol que se asigna'), 'DOC')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Asignar «Docente»' }))

    expect(await within(dialog).findByText('Listo: 2 de 2')).toBeInTheDocument()
    // María already was a teacher: nothing was sent for her.
    expect(fake.sent('PUT /v1/users/1/roles/DOC')).toHaveLength(0)
    expect(fake.sent('PUT /v1/users/3/roles/DOC')).toHaveLength(1)

    // The dialog has its X and a "Cerrar" at the bottom: both close it.
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Cerrar' }).at(-1)!)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
    // The table shows the new role without reading the list again.
    const ana = rows().find((row) => row.textContent?.includes('Ana Mora'))!
    expect(within(ana).getByRole('list', { name: 'Roles de Ana Mora' })).toHaveTextContent('Docente')
  })

  it('asks before it closes the sessions and says who failed, so that only that person is repeated', async () => {
    const fake = await openWith({
      'POST /v1/users/1/session-revocations': { status: 200, body: { userId: '1', revokedAt: '2026-12-02T15:00:00Z' } },
      'POST /v1/users/2/session-revocations': [{ status: 503 }, { status: 200, body: { userId: '2', revokedAt: '2026-12-02T15:01:00Z' } }],
    })
    await pick('María López')
    await pick('José Pérez')
    await userEvent.click(within(toolbar()).getByRole('button', { name: 'Revocar sesiones' }))

    const dialog = await screen.findByRole('dialog', { name: 'Revocar sesiones' })
    expect(within(dialog).getByText('2 personas')).toBeInTheDocument()
    expect(within(dialog).getByText('Confirme la revocación')).toBeInTheDocument()
    expect(fake.sent('POST /v1/users/1/session-revocations')).toHaveLength(0)

    await userEvent.click(within(dialog).getByRole('button', { name: 'Revocar las sesiones' }))
    expect(await within(dialog).findByText('1 de 2 listas; 1 no se pudieron')).toBeInTheDocument()
    expect(within(dialog).getByText(/José Pérez:/)).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Repetir las que fallaron' }))
    expect(await within(dialog).findByText('Listo: 2 de 2')).toBeInTheDocument()
    expect(fake.sent('POST /v1/users/1/session-revocations')).toHaveLength(1)
    expect(fake.sent('POST /v1/users/2/session-revocations')).toHaveLength(2)
  })

  it('exports the selected people as a file', async () => {
    const urls = vi.fn(() => 'blob:users')
    const revoke = vi.fn()
    const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL }
    URL.createObjectURL = urls
    URL.revokeObjectURL = revoke
    const downloads: string[] = []
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(this.download)
    })
    try {
      await openWith()
      await pick('María López')
      await pick('Ana Mora')
      await userEvent.click(within(toolbar()).getByRole('button', { name: 'Exportar' }))
      expect(downloads).toEqual(['usuarios.csv'])
      expect(urls).toHaveBeenCalledTimes(1)
      expect(revoke).toHaveBeenCalledWith('blob:users')
    } finally {
      click.mockRestore()
      URL.createObjectURL = original.create
      URL.revokeObjectURL = original.revoke
    }
  })
})

describe('new user', () => {
  it('offers the two kinds of account in one place and changes the form with the choice', async () => {
    await renderSignedIn('/users/new')
    expect(await screen.findByRole('heading', { name: 'Nuevo usuario' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Cuenta local/ })).toBeChecked()
    expect(screen.getByLabelText('Primer nombre')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('radio', { name: /Invitación por correo/ }))
    expect(screen.getByLabelText('Correo electrónico')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Invitación por correo/ })).toBeChecked()
    expect(screen.queryByLabelText('Primer nombre')).not.toBeInTheDocument()
  })

  it('creates an administrative account with only a user name', async () => {
    const fake = createFakeApi({
      'POST /v1/administrative-accounts': {
        status: 201,
        body: { userId: '9', username: 'soporte', temporaryPassword: 'Temporal-1' },
      },
    })
    await renderSignedIn('/users/new?type=admin', { api: fake.api })
    await userEvent.type(await screen.findByLabelText('Usuario'), 'soporte')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Temporal-1')).toBeInTheDocument()
    expect(fake.sent('POST /v1/administrative-accounts')).toEqual([{ username: 'soporte' }])
  })

  it('shows "Usuarios" as the way back and no option of its own in the side bar', async () => {
    await renderSignedIn('/users/new')
    await screen.findByRole('heading', { name: 'Nuevo usuario' })
    expect(screen.getAllByRole('link', { name: 'Usuarios' }).length).toBeGreaterThan(0)
    expect(within(screen.getAllByRole('navigation', { name: 'Opciones de Usuarios' })[0]!).queryByRole('link', { name: 'Nuevo usuario' })).not.toBeInTheDocument()
  })
})
