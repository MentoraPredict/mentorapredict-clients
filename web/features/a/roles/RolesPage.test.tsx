import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const catalogue = { permissions: ['att.attendance.read', 'idn.account.create'] }
const ROLE = {
  id: '3f0c1c52-6a52-4a52-9a3b-0f3a5c1a2b77',
  name: 'Apoyo de secretaría',
  token: 'CUSTOM:3f0c1c52-6a52-4a52-9a3b-0f3a5c1a2b77',
  permissions: ['idn.account.create', 'att.attendance.read'],
}
const CREATE = 'POST /v1/roles'
const LEVELLED = ['idn.account.read', 'idn.account.create', 'idn.account.update', 'idn.account.delete']

const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1)

async function openList(roles: unknown[] = [ROLE], path = '/settings/roles') {
  const fake = createFakeApi({
    'GET /v1/roles': { status: 200, body: { roles } },
    'GET /v1/permissions': { status: 200, body: catalogue },
  })
  await renderSignedIn(path, { api: fake.api })
  return fake
}

async function openNew(routes: Parameters<typeof createFakeApi>[0] = {}) {
  const fake = createFakeApi({
    'GET /v1/roles': { status: 200, body: { roles: [] } },
    'GET /v1/permissions': { status: 200, body: catalogue },
    ...routes,
  })
  await renderSignedIn('/settings/roles/new', { api: fake.api })
  await screen.findByRole('checkbox', { name: 'Crear: cuentas' })
  return fake
}

async function fillAndSave() {
  await userEvent.type(screen.getByLabelText('Nombre del rol'), ROLE.name)
  await userEvent.click(screen.getByRole('checkbox', { name: 'Crear: cuentas' }))
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
}

describe('roles, in one table', () => {
  it('lists the base roles and the custom ones together, with their type and how many permissions', async () => {
    await openList()
    await screen.findByRole('table', { name: 'Roles de la institución' })
    expect(rows()).toHaveLength(11)
    const admin = rows().find((row) => row.textContent?.includes('Administrador de la institución'))!
    expect(within(admin).getByText('Base')).toBeInTheDocument()
    expect(within(admin).getByText('77')).toBeInTheDocument()
    const custom = rows().find((row) => row.textContent?.includes(ROLE.name))!
    expect(within(custom).getByText('Personalizado')).toBeInTheDocument()
    expect(within(custom).getByText('2')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Nuevo rol' })).toHaveAttribute('href', '/settings/roles/new')
  })

  it('has the search in front of the breadcrumbs and "Nuevo rol" under them, as the list of users', async () => {
    await openList()
    await screen.findByRole('table', { name: 'Roles de la institución' })
    const crumbs = screen.getByRole('navigation', { name: 'Ruta de navegación' })
    expect(within(crumbs.parentElement!).getByRole('search')).toBeInTheDocument()
    const create = screen.getByRole('link', { name: 'Nuevo rol' })
    expect(crumbs.parentElement).not.toContainElement(create)
    expect(crumbs.compareDocumentPosition(create) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('is a single option of Configuración, with no separate base roles', async () => {
    await openList()
    await screen.findByRole('table')
    expect(screen.getAllByRole('link', { name: 'Roles' }).length).toBeGreaterThan(0)
    expect(screen.queryByRole('link', { name: 'Roles base' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Roles personalizados' })).not.toBeInTheDocument()
  })

  it('filters by type from the search bar', async () => {
    await openList()
    await screen.findByRole('table')
    await userEvent.click(screen.getByRole('button', { name: 'Filtros' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Personalizados' }))
    expect(rows()).toHaveLength(1)
  })

  it('shows the failure of the server', async () => {
    const fake = createFakeApi({ 'GET /v1/roles': { status: 503 } })
    await renderSignedIn('/settings/roles', { api: fake.api })
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})

describe('one role', () => {
  it('shows the permissions of a base role in a table, with how far each one reaches', async () => {
    await openList([], '/settings/roles/DOC')
    expect(await screen.findByRole('heading', { name: 'Docente' })).toBeInTheDocument()
    expect(screen.getByText('Base', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Permisos de Docente' })).toBeInTheDocument()
    expect(screen.getAllByText('Consultar · Sus clases, Su paralelo de tutoría').length).toBeGreaterThan(0)
  })

  it('shows the sensitive data only to the student counselling role', async () => {
    await openList([], '/settings/roles/ADM')
    await screen.findByRole('table', { name: /Permisos de/ })
    expect(screen.queryByText('Datos sensibles de personas')).not.toBeInTheDocument()
  })

  it('shows the sensitive data of people in the counselling role', async () => {
    await openList([], '/settings/roles/DEC')
    expect(await screen.findByText('Datos sensibles de personas')).toBeInTheDocument()
  })

  it('shows the permissions of a custom role, with no scope', async () => {
    await openList([ROLE], `/settings/roles/${ROLE.id}`)
    expect(await screen.findByRole('heading', { name: ROLE.name })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Permisos sobre Cuentas' })).toHaveTextContent('Crear')
    expect(screen.getByRole('list', { name: 'Permisos sobre Cuentas' })).not.toHaveTextContent('·')
  })

  it('is the base sheet: the name and the type in two columns and the permissions in a tab', async () => {
    await openList([ROLE], `/settings/roles/${ROLE.id}`)
    expect(await screen.findByRole('heading', { level: 1, name: ROLE.name })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ayuda/ })).toBeInTheDocument()
    expect(screen.getByText('Personalizado', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Permisos', selected: true })).toBeInTheDocument()
    expect(screen.getByRole('table', { name: `Permisos de ${ROLE.name}` })).toBeInTheDocument()
    // The card is as wide as the page, like the one of a user.
    expect(document.querySelector('[class*="max-w-2xl"]')).not.toBeInTheDocument()
  })

  it('edits a custom role from the button to add a permission and saves what was chosen', async () => {
    const fake = createFakeApi({
      'GET /v1/roles': { status: 200, body: { roles: [ROLE] } },
      'GET /v1/permissions': { status: 200, body: catalogue },
      [`PUT /v1/roles/${ROLE.id}`]: { status: 200, body: ROLE },
    })
    await renderSignedIn(`/settings/roles/${ROLE.id}`, { api: fake.api })
    await userEvent.click(await screen.findByRole('button', { name: 'Agregar permiso' }))

    expect(await screen.findByLabelText('Nombre del rol')).toHaveValue(ROLE.name)
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByRole('heading', { name: ROLE.name })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
    expect(fake.sent(`PUT /v1/roles/${ROLE.id}`)).toHaveLength(1)
  })

  it('does not delete a role that somebody holds, and says why', async () => {
    const fake = createFakeApi({
      'GET /v1/roles': { status: 200, body: { roles: [ROLE] } },
      'GET /v1/permissions': { status: 200, body: catalogue },
      [`DELETE /v1/roles/${ROLE.id}`]: { status: 409 },
    })
    await renderSignedIn(`/settings/roles/${ROLE.id}`, { api: fake.api })
    await userEvent.click(await screen.findByRole('button', { name: 'Acciones' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar rol' }))

    expect(await screen.findByText('Alguien tiene este rol')).toBeInTheDocument()
  })

  it('keeps the button to add a permission off in a base role, which cannot be changed', async () => {
    await openList([], '/settings/roles/DOC')
    expect(await screen.findByRole('tab', { name: 'Permisos', selected: true })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agregar permiso' })).toBeDisabled()
    expect(screen.getByText(/no se pueden cambiar/)).toBeInTheDocument()
  })

  it('offers "Duplicar" in the actions, which opens a new role with the name and the permissions of this one', async () => {
    await openList([ROLE], `/settings/roles/${ROLE.id}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Acciones' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Duplicar' }))

    expect(await screen.findByLabelText('Nombre del rol')).toHaveValue(`Copia de ${ROLE.name}`)
    expect(screen.getByText('2 permisos elegidos.', { exact: false })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Crear: cuentas' })).toBeChecked()
  })

  it('does not offer to delete a base role', async () => {
    await openList([], '/settings/roles/DOC')
    await userEvent.click(await screen.findByRole('button', { name: 'Acciones' }))
    expect(screen.getByRole('menuitem', { name: 'Duplicar' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /^Eliminar/ })).not.toBeInTheDocument()
  })

  it('is reached from the table, by the name and from the row', async () => {
    await openList()
    await userEvent.click(await screen.findByRole('link', { name: ROLE.name }))
    expect(await screen.findByRole('heading', { name: ROLE.name })).toBeInTheDocument()
    // The way back is the breadcrumb: Configuración > Roles > the role.
    expect(screen.queryByRole('link', { name: 'Volver a los roles' })).not.toBeInTheDocument()
    expect(within(screen.getByRole('navigation', { name: 'Ruta de navegación' })).getByRole('link', { name: 'Roles' })).toHaveAttribute('href', '/settings/roles')
  })

  it('says when there is no such role', async () => {
    await openList([], '/settings/roles/00000000-0000-4000-8000-000000000000')
    expect(await screen.findByText('Rol no encontrado')).toBeInTheDocument()
  })
})

describe('a new role', () => {
  it('offers only the permissions of the catalogue, saves the role and opens its page', async () => {
    const { sent } = await openNew({
      [CREATE]: { status: 201, body: { ...ROLE, permissions: ['idn.account.create'] } },
      // The page of the new role reads the roles when it opens.
      'GET /v1/roles': { status: 200, body: { roles: [{ ...ROLE, permissions: ['idn.account.create'] }] } },
    })
    expect(screen.getAllByRole('checkbox')).toHaveLength(catalogue.permissions.length)

    await fillAndSave()

    expect(await screen.findByRole('heading', { name: ROLE.name })).toBeInTheDocument()
    expect(screen.getByText('Crear el rol no se lo concede a nadie.')).toBeInTheDocument()
    expect(sent(CREATE)).toEqual([{ name: ROLE.name, permissions: ['idn.account.create'] }])
  })

  it('shows the permissions as a matrix and ticks a whole column, or everything, with a button', async () => {
    await openNew({ 'GET /v1/permissions': { status: 200, body: { permissions: LEVELLED } } })
    const matrix = screen.getByRole('table', { name: 'Permisos de Identidad y acceso' })
    // One column for each action of the service and a box in each cell.
    expect(within(matrix).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'Recurso',
      'Consultar',
      'Crear',
      'Modificar',
      'Eliminar',
    ])
    expect(within(matrix).getByRole('rowheader', { name: /Cuentas/ })).toBeInTheDocument()

    const read = screen.getByRole('button', { name: 'Consultar en Identidad y acceso' })
    expect(read).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(read)
    expect(screen.getByRole('checkbox', { name: 'Consultar: cuentas' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Eliminar: cuentas' })).not.toBeChecked()
    expect(read).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('1 permiso elegido.', { exact: false })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Marcar todo en Identidad y acceso' }))
    expect(screen.getByText('4 permisos elegidos.', { exact: false })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('checkbox', { name: 'Eliminar: cuentas' }))
    expect(screen.getByText('3 permisos elegidos.', { exact: false })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Quitar todo en Identidad y acceso' }))
    expect(screen.getByText('Aún no eligió ningún permiso.', { exact: false })).toBeInTheDocument()
  })

  it('lets a wide matrix scroll by itself instead of widening the page: everything that holds it can shrink', async () => {
    await openNew()
    const matrix = screen.getByRole('table', { name: 'Permisos de Identidad y acceso' })
    // The table is wider than a phone, so its box scrolls...
    expect(matrix.parentElement).toHaveClass('overflow-x-auto')
    // ...and the boxes around it (a fieldset does not shrink by itself) are allowed to be narrower than their content.
    expect(matrix.closest('details')).toHaveClass('min-w-0')
    expect(screen.getByRole('group', { name: 'Permisos del catálogo' })).toHaveClass('min-w-0')
    expect(screen.getByRole('tabpanel')).toHaveClass('min-w-0')
  })

  it('narrows the matrix with the search and keeps what was ticked', async () => {
    await openNew()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Crear: cuentas' }))
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar permiso' }), 'asistencia')

    expect(screen.queryByRole('checkbox', { name: 'Crear: cuentas' })).not.toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Consultar: asistencia' })).toBeInTheDocument()

    await userEvent.clear(screen.getByRole('searchbox', { name: 'Buscar permiso' }))
    expect(screen.getByRole('checkbox', { name: 'Crear: cuentas' })).toBeChecked()

    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar permiso' }), 'zzz')
    expect(screen.getByText('Ningún permiso coincide', { exact: false })).toBeInTheDocument()
  })

  it('does not send the role when Enter is pressed in the search box', async () => {
    const { sent } = await openNew()
    await userEvent.type(screen.getByLabelText('Nombre del rol'), ROLE.name)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar permiso' }), 'cuentas{Enter}')
    // A submit would have complained that no permission is ticked.
    expect(screen.queryByText('Elija al menos un permiso.')).not.toBeInTheDocument()
    expect(sent(CREATE)).toEqual([])
  })

  it.each([
    [409, undefined, 'Ya existe un rol con ese nombre'],
    [422, { unknownPermissions: ['idn.account.create'] }, 'idn.account.create'],
    [503, undefined, 'No se confirmó la creación del rol'],
    [403, undefined, 'No tiene permiso'],
  ])('shows the rejection %i and keeps the form', async (status, body, text) => {
    await openNew({ [CREATE]: { status, body } })
    await fillAndSave()

    expect(await screen.findByRole('alert')).toHaveTextContent(text)
    expect(screen.getByLabelText('Nombre del rol')).toHaveValue(ROLE.name)
  })

  it('is the base sheet too, with the permissions in a tab and a way to cancel', async () => {
    await openNew()
    expect(screen.getByRole('heading', { level: 1, name: 'Nuevo rol' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Permisos', selected: true })).toBeInTheDocument()
    expect(screen.getByText('Personalizado', { selector: 'span' })).toBeInTheDocument()
    // "Guardar" and "Descartar" are in front of the breadcrumbs, as on every screen that edits.
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Descartar' })).toBeInTheDocument()
  })

  it('asks for a name and a permission before sending', async () => {
    const { sent } = await openNew()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(screen.getByText('Escriba el nombre del rol.')).toBeInTheDocument()
    expect(screen.getByText('Elija al menos un permiso.')).toBeInTheDocument()
    expect(sent(CREATE)).toEqual([])
  })
})
