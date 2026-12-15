import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'
import { registerSlot, unregisterSlot } from '@/views/registries'
import { appViews, customizations } from '@/views/ViewsContext'

const USER = '99999999-8888-4777-8666-555555555555'
/** What the form keeps for a one-byte PNG: the image as data. */
const PHOTO = 'data:image/png;base64,eA=='
const CUSTOM = {
  id: '3f0c1c52-6a52-4a52-9a3b-0f3a5c1a2b77',
  name: 'Apoyo de secretaría',
  token: 'CUSTOM:3f0c1c52-6a52-4a52-9a3b-0f3a5c1a2b77',
  permissions: ['idn.account.create'],
}
const PEOPLE = [
  { userId: '1', username: 'mlopez', name: 'María López', roles: ['ADM'], method: 'KEYCLOAK', active: true },
  { userId: USER, username: 'pcevallos', name: 'Patricia Cevallos', email: 'patricia@ue.ec', roles: ['DOC'], method: 'LOCAL', active: false },
]
const READ = `GET /v1/users/${USER}/roles`
const ASSIGN = `PUT /v1/users/${USER}/roles/${encodeURIComponent(CUSTOM.token)}`
const REMOVE = `DELETE /v1/users/${USER}/roles/DOC`
const REVOKE = `POST /v1/users/${USER}/session-revocations`
const HISTORY = `GET /v1/users/${USER}/history`
const PATCH = `PATCH /v1/users/${USER}`
const DIRECT = `GET /v1/users/${USER}/permissions`
const GRANT = `PUT /v1/users/${USER}/permissions/grants/aud.log.read`
const DENY = `PUT /v1/users/${USER}/permissions/denials/aud.log.read`
const KEYCLOAK = `GET /v1/users/${USER}/keycloak-account`
const revoked = { status: 200, body: { userId: USER, revokedAt: '2026-12-02T15:00:00Z' } }

const answer = (...roles: string[]) => ({ status: 200, body: { userId: USER, roles } })

async function openUser(routes: Parameters<typeof createFakeApi>[0] = {}, path = `/users/${USER}`) {
  const fake = createFakeApi({
    'GET /v1/users': { status: 200, body: { users: PEOPLE } },
    [READ]: answer('DOC'),
    'GET /v1/roles': { status: 200, body: { roles: [CUSTOM] } },
    [HISTORY]: { status: 200, body: { entries: [] } },
    [DIRECT]: { status: 200, body: { userId: USER, grants: [], denials: [] } },
    ...routes,
  })
  await renderSignedIn(path, { api: fake.api })
  return fake
}

const table = () => screen.getByRole('table', { name: 'Roles asignados' })
const remove = async (name: string) => userEvent.click(await screen.findByRole('button', { name: `Quitar ${name}` }))
const save = async () => userEvent.click(await screen.findByRole('button', { name: 'Guardar' }))
const openActions = async () => userEvent.click(await screen.findByRole('button', { name: 'Acciones' }))
const askToRevoke = async () => {
  await openActions()
  await userEvent.click(screen.getByRole('menuitem', { name: 'Revocar todas las sesiones' }))
}
const SAVE = { name: 'Guardar' }

describe('one user', () => {
  it('shows the data in one sheet, with the state inside it, and the roles in a table inside a tab', async () => {
    await openUser()
    expect(await screen.findByRole('heading', { name: 'Patricia Cevallos' })).toBeInTheDocument()
    expect(screen.getByText('pcevallos')).toBeInTheDocument()
    expect(screen.getByText('patricia@ue.ec')).toBeInTheDocument()
    expect(screen.getByText('Cuenta local')).toBeInTheDocument()
    // The administrator may change the name and the photo: they are inputs, split into their parts.
    expect(screen.getByLabelText('Nombre')).toHaveValue('Patricia')
    expect(screen.getByLabelText('Apellido')).toHaveValue('Cevallos')
    expect(screen.getByLabelText('Segundo nombre')).toHaveValue('')
    // The photo is changed from the + next to the initials, not from a field.
    expect(screen.queryByLabelText('Foto')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agregar una foto' })).toBeInTheDocument()
    // The user name, the e-mail and the access method are not inputs.
    expect(screen.queryByLabelText('Usuario')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Correo')).not.toBeInTheDocument()
    // The roles have their own tab, and the identifier is not shown outside the debug mode.
    expect(screen.queryByText(USER)).not.toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Roles de la persona' })).not.toBeInTheDocument()

    // This account is not active: the state says archived, and so does the ribbon of the card.
    const state = screen.getByRole('list', { name: 'Estado de la cuenta' })
    expect(within(state).getByText('Archivado').closest('li')).toHaveAttribute('aria-current', 'step')
    expect(within(state).getByText('Activo').closest('li')).not.toHaveAttribute('aria-current')
    expect(document.querySelector('[data-ribbon]')).toHaveTextContent('Archivado')
    expect(state.closest('.relative')).toContainElement(document.querySelector<HTMLElement>('[data-ribbon]'))

    expect(screen.getByRole('tab', { name: 'Roles y permisos' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('tab', { name: 'Permisos' })).not.toBeInTheDocument()
    expect(within(table()).getByText('Docente')).toBeInTheDocument()
    expect(within(table()).getByText('Base')).toBeInTheDocument()
    expect(screen.getByText('Estas asignaciones todavía no cambian el ingreso')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Historial y notas/ })).toBeInTheDocument()
    // There is nothing to save yet, and no "Modificar" step.
    expect(screen.queryByRole('button', SAVE)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Modificar' })).not.toBeInTheDocument()
  })

  it('has no ribbon for an active account', async () => {
    await openUser(
      { 'GET /v1/users/1/roles': { status: 200, body: { userId: '1', roles: ['ADM'] } }, 'GET /v1/users/1/history': { status: 200, body: { entries: [] } } },
      '/users/1',
    )
    expect(await screen.findByRole('heading', { name: 'María López' })).toBeInTheDocument()
    expect(document.querySelector('[data-ribbon]')).not.toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Estado de la cuenta' })).getByText('Activo').closest('li')).toHaveAttribute('aria-current', 'step')
  })

  it('puts the actions in a menu in front of the breadcrumbs, and says which ones the service does not offer yet', async () => {
    await openUser()
    await openActions()
    const menu = screen.getByRole('menu', { name: 'Acciones' })
    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Enlazar con Keycloak',
      'Revocar todas las sesiones',
      expect.stringMatching(/^Restaurar usuario/),
      expect.stringMatching(/^Duplicar/),
      expect.stringMatching(/^Eliminar/),
    ])
    for (const name of [/Restaurar usuario/, /Duplicar/, /Eliminar/]) {
      expect(within(menu).getByRole('menuitem', { name })).toHaveAttribute('aria-disabled', 'true')
    }
    expect(within(menu).getByRole('menuitem', { name: /Eliminar/ })).toHaveTextContent('Aún no disponible')

    // Same row as the breadcrumbs.
    expect(screen.getByRole('navigation', { name: 'Ruta de navegación' }).parentElement).toContainElement(
      screen.getByRole('button', { name: 'Acciones' }),
    )
  })

  it('shows the identifier and the other metadata only in debug mode, which the administrator turns on in the user menu', async () => {
    await openUser()
    await openActions()
    expect(screen.queryByRole('menuitem', { name: 'Metadatos' })).not.toBeInTheDocument()
    await userEvent.keyboard('{Escape}')

    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    await userEvent.click(screen.getByRole('switch', { name: 'Mostrar datos técnicos' }))
    await userEvent.keyboard('{Escape}')

    await openActions()
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Metadatos' }))
    const dialog = await screen.findByRole('dialog', { name: 'Metadatos' })
    expect(within(dialog).getByText(USER)).toBeInTheDocument()
    expect(within(dialog).getByText('LOCAL')).toBeInTheDocument()
    expect(within(dialog).getByText('DOC')).toBeInTheDocument()
  })

  it('says in the metadata which view draws the sheet, who changes it, and links to edit it', async () => {
    await openUser()
    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    await userEvent.click(screen.getByRole('switch', { name: 'Mostrar datos técnicos' }))
    await userEvent.keyboard('{Escape}')
    await openActions()
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Metadatos' }))
    const dialog = await screen.findByRole('dialog', { name: 'Metadatos' })

    expect(within(dialog).getByText('identity.user.form')).toBeInTheDocument()
    expect(within(dialog).getByText('Formulario')).toBeInTheDocument()
    expect(within(dialog).getByText('identity.user')).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: 'Editar la vista' })).toHaveAttribute('href', '/settings/views/identity.user.form')
    expect(within(dialog).getByText('Ninguno cambia esta vista')).toBeInTheDocument()
    expect(within(dialog).getAllByText('Ninguno').length).toBeGreaterThan(0)
  })

  it('links with Keycloak from the menu', async () => {
    await openUser()
    await openActions()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Enlazar con Keycloak' }))
    expect(await screen.findByRole('dialog', { name: 'Enlazar con Keycloak' })).toBeInTheDocument()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('opens the confirmation to revoke the sessions from the menu, in the tab of the sessions', async () => {
    const { sent } = await openUser({ [REVOKE]: revoked })
    await openActions()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Revocar todas las sesiones' }))

    expect(screen.getByRole('tab', { name: 'Sesiones' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Confirme la revocación')).toBeInTheDocument()
    expect(sent(REVOKE)).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Revocar todas las sesiones' }))
    expect(await screen.findByText('Sesiones revocadas')).toBeInTheDocument()
    expect(sent(REVOKE)).toHaveLength(1)
  })

  it('has a smart button for what the tabs do not show: the Keycloak account, and not the roles, the sessions or the history', async () => {
    await openUser({ [KEYCLOAK]: { status: 404 } })
    const summary = await screen.findByRole('list', { name: 'Resumen de la persona' })
    expect(within(summary).getAllByRole('button')).toHaveLength(1)
    expect(await within(summary).findByRole('button', { name: 'Cuenta de Keycloak: Sin enlazar' })).toBeInTheDocument()

    await userEvent.click(within(summary).getByRole('button', { name: 'Cuenta de Keycloak: Sin enlazar' }))
    expect(await screen.findByRole('dialog', { name: 'Enlazar con Keycloak' })).toBeInTheDocument()
  })

  it('says that the Keycloak account is linked', async () => {
    await openUser({ [KEYCLOAK]: { status: 200, body: { subject: 's', found: true, username: 'pcevallos' } } })
    expect(await screen.findByRole('button', { name: 'Cuenta de Keycloak: Enlazada' })).toBeInTheDocument()
  })

  it('lets the administrator change the name and the photo, and saves them with Guardar', async () => {
    const updated = { ...PEOPLE[1], name: 'Patricia María Cevallos', firstName: 'Patricia', secondName: 'María', surname: 'Cevallos', picture: PHOTO }
    const { sent } = await openUser({ [PATCH]: { status: 200, body: updated } })
    expect(screen.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()

    await userEvent.type(await screen.findByLabelText('Segundo nombre'), 'María')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar una foto' }))
    const dialog = await screen.findByRole('dialog', { name: 'Foto de la persona' })
    // The person chooses a file from the computer; there is no address to write.
    expect(within(dialog).queryByLabelText('Dirección de la foto')).not.toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Usar esta foto' })).toBeDisabled()
    await userEvent.upload(within(dialog).getByLabelText('Elegir una imagen'), new File(['x'], 'p.png', { type: 'image/png' }))
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Usar esta foto' })).toBeEnabled())
    await userEvent.click(within(dialog).getByRole('button', { name: 'Usar esta foto' }))

    // The photo waits for Guardar, like the name.
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cambiar la foto' })).toBeInTheDocument()
    expect(sent(PATCH)).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Datos guardados')).toBeInTheDocument()
    expect(sent(PATCH)).toEqual([{ firstName: 'Patricia', secondName: 'María', surname: 'Cevallos', picture: PHOTO }])
    expect(screen.getByRole('heading', { name: 'Patricia María Cevallos' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
  })

  it('removes the photo from the same dialog', async () => {
    const withPhoto = { ...PEOPLE[1], picture: 'https://fotos.example/p.png' }
    const { sent } = await openUser({ 'GET /v1/users': { status: 200, body: { users: [PEOPLE[0], withPhoto] } }, [PATCH]: { status: 200, body: PEOPLE[1] } })
    await userEvent.click(await screen.findByRole('button', { name: 'Cambiar la foto' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Quitar la foto' }))
    expect(screen.getByRole('button', { name: 'Agregar una foto' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await screen.findByText('Datos guardados')
    // Empty tells the server to remove it.
    expect(sent(PATCH)).toEqual([{ firstName: 'Patricia', surname: 'Cevallos', picture: '' }])
  })

  it('does not accept a file that is not an image, and does not send a name without first name', async () => {
    const { sent } = await openUser({ [PATCH]: { status: 200, body: PEOPLE[1] } })
    await userEvent.click(await screen.findByRole('button', { name: 'Agregar una foto' }))
    const dialog = screen.getByRole('dialog', { name: 'Foto de la persona' })
    // The browser filters by type in its own window; this one tries to get past it.
    await userEvent.setup({ applyAccept: false }).upload(within(dialog).getByLabelText('Elegir una imagen'), new File(['x'], 'datos.pdf', { type: 'application/pdf' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Elija una imagen PNG, JPG o WebP.')
    expect(within(dialog).getByRole('button', { name: 'Usar esta foto' })).toBeDisabled()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()

    await userEvent.clear(screen.getByLabelText('Nombre'))
    // The error waits until the person tries to save.
    expect(screen.queryByText('Escriba el nombre.')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription('Escriba el nombre.')
    expect(sent(PATCH)).toHaveLength(0)
  })

  it('discards the changes to the name with Descartar', async () => {
    await openUser()
    await userEvent.type(await screen.findByLabelText('Segundo nombre'), 'María')
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(screen.getByLabelText('Segundo nombre')).toHaveValue('')
    expect(screen.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
  })

  it('says when the service does not accept the change, and keeps what was typed', async () => {
    await openUser({ [PATCH]: { status: 404 } })
    await userEvent.type(await screen.findByLabelText('Segundo nombre'), 'María')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('No se pudieron guardar los datos')).toBeInTheDocument()
    expect(screen.getByLabelText('Segundo nombre')).toHaveValue('María')
  })

  it('saves the name and the roles together with one Guardar', async () => {
    const { sent } = await openUser({ [PATCH]: { status: 200, body: { ...PEOPLE[1], secondName: 'María', name: 'Patricia María Cevallos' } }, [REMOVE]: answer() })
    await userEvent.type(await screen.findByLabelText('Segundo nombre'), 'María')
    await remove('Docente')
    await save()
    await userEvent.click(await screen.findByRole('button', { name: 'Confirmar y guardar' }))
    expect(await screen.findByText('Cambios guardados')).toBeInTheDocument()
    expect(sent(PATCH)).toHaveLength(1)
    expect(sent(REMOVE)).toHaveLength(1)
  })

  it('is reached from the table, by the name', async () => {
    await openUser({}, '/users')
    await userEvent.click(await screen.findByRole('link', { name: 'Patricia Cevallos' }))
    expect(await screen.findByRole('heading', { name: 'Patricia Cevallos' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Ruta de navegación' })).toHaveTextContent('Patricia Cevallos')
  })

  it('is reached from the table, from anywhere in the row: its one link is stretched over it', async () => {
    await openUser({}, '/users')
    const link = await screen.findByRole('link', { name: 'Patricia Cevallos' })
    const row = link.closest('tr')!
    // A browser sends the click anywhere in the row to the link that covers it; jsdom does not draw that cover.
    expect(link).toHaveClass('after:absolute', 'after:inset-0')
    expect(within(row).getAllByRole('link')).toHaveLength(1)
    expect(link).toHaveAttribute('href', expect.stringMatching(/^\/users\//))
  })

  it('adds a role in a new row that has the list inside, and changes nothing until Guardar', async () => {
    const { sent } = await openUser({ [ASSIGN]: answer(CUSTOM.token, 'DOC') })
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo' }))
    const select = screen.getByLabelText('Rol de la fila nueva')
    expect(select).toHaveFocus()
    // A role that the user already has is not offered again.
    expect(within(select).queryByRole('option', { name: 'Docente' })).not.toBeInTheDocument()
    // An empty row is not a change, so there is nothing to save yet.
    expect(screen.queryByRole('button', SAVE)).not.toBeInTheDocument()

    await userEvent.selectOptions(select, CUSTOM.token)
    expect(select).toHaveValue(CUSTOM.token)
    expect(sent(ASSIGN)).toHaveLength(0)

    await save()
    expect(await screen.findByText('Cambios guardados')).toBeInTheDocument()
    expect(sent(ASSIGN)).toHaveLength(1)
    expect(within(table()).getByText(CUSTOM.name)).toBeInTheDocument()
    expect(within(table()).getByText('Personalizado')).toBeInTheDocument()
    expect(screen.queryByLabelText('Rol de la fila nueva')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', SAVE)).not.toBeInTheDocument()
  })

  it('lets the person add several rows, offers each role once, and drops a row', async () => {
    await openUser()
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo' }))
    const [first, second] = screen.getAllByLabelText('Rol de la fila nueva')
    await userEvent.selectOptions(first!, CUSTOM.token)
    expect(within(second!).queryByRole('option', { name: /Apoyo de secretaría/ })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Quitar la fila nueva' }))
    expect(screen.getAllByLabelText('Rol de la fila nueva')).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: `Quitar ${CUSTOM.name}` }))
    expect(screen.queryByLabelText('Rol de la fila nueva')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', SAVE)).not.toBeInTheDocument()
  })

  it('asks for confirmation before removing a role, because it closes the sessions', async () => {
    const { sent } = await openUser({ [REMOVE]: answer() })
    await remove('Docente')
    expect(within(table()).getByText('Se retirará')).toBeInTheDocument()

    await save()
    expect(screen.getByText(/se cierran todas las sesiones/)).toBeInTheDocument()
    expect(sent(REMOVE)).toHaveLength(0)

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar y guardar' }))
    expect(await screen.findByText('Cambios guardados')).toBeInTheDocument()
    expect(screen.getByText(/no tiene roles asignados/)).toBeInTheDocument()
    expect(sent(REMOVE)).toHaveLength(1)
  })

  it('shows Guardar and Descartar in front of the breadcrumbs only while there is something to save', async () => {
    const { sent } = await openUser()
    const crumbs = await screen.findByRole('navigation', { name: 'Ruta de navegación' })
    await remove('Docente')
    expect(crumbs.parentElement).toContainElement(screen.getByRole('button', SAVE))

    await userEvent.click(screen.getByRole('button', { name: 'Deshacer Docente' }))
    expect(screen.queryByText('Se retirará')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', SAVE)).not.toBeInTheDocument()

    await remove('Docente')
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(within(table()).getByText('Docente')).toBeInTheDocument()
    expect(screen.queryByText('Se retirará')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', SAVE)).not.toBeInTheDocument()
    expect(sent(REMOVE)).toHaveLength(0)
  })

  it('keeps the role when the removal could not be completed, and repeats it', async () => {
    const { sent } = await openUser({ [REMOVE]: [{ status: 503 }, answer()] })
    await remove('Docente')
    await save()
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar y guardar' }))

    expect(await screen.findByText('No se pudo retirar el rol')).toBeInTheDocument()
    expect(within(table()).getByText('Docente')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Repetir la solicitud' }))
    expect(await screen.findByText('Cambios guardados')).toBeInTheDocument()
    expect(sent(REMOVE)).toHaveLength(2)
  })

  it('keeps what was saved when a later change fails', async () => {
    await openUser({ [ASSIGN]: answer(CUSTOM.token, 'DOC'), [REMOVE]: { status: 503 } })
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo' }))
    await userEvent.selectOptions(screen.getByLabelText('Rol de la fila nueva'), CUSTOM.token)
    await remove('Docente')
    await save()
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar y guardar' }))

    expect(await screen.findByText('No se pudo retirar el rol')).toBeInTheDocument()
    // The new role was saved, so it is no longer pending.
    expect(within(table()).getByText(CUSTOM.name)).toBeInTheDocument()
    expect(screen.queryByLabelText('Rol de la fila nueva')).not.toBeInTheDocument()
    expect(within(table()).getByText('Se retirará')).toBeInTheDocument()
  })

  it('says in the sessions tab that there is nothing to list, and has no button to revoke: that is in the actions', async () => {
    await openUser()
    await userEvent.click(await screen.findByRole('tab', { name: 'Sesiones' }))
    expect(screen.getByText('No hay sesiones para mostrar')).toBeInTheDocument()
    expect(screen.getByText(/en el menú Acciones/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Revocar/ })).not.toBeInTheDocument()
  })

  it('asks before closing the sessions, naming the person, and goes back to the message when cancelled', async () => {
    const { sent } = await openUser({ [REVOKE]: revoked })
    await askToRevoke()

    expect(screen.getByText('Confirme la revocación')).toBeInTheDocument()
    expect(screen.getByText('Patricia Cevallos', { selector: 'strong' })).toBeInTheDocument()
    expect(sent(REVOKE)).toHaveLength(0)

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByText('No hay sesiones para mostrar')).toBeInTheDocument()
    expect(sent(REVOKE)).toHaveLength(0)
  })

  it('reports the revocation without claiming that every service rejects the token at once', async () => {
    const { sent } = await openUser({ [REVOKE]: revoked })
    await askToRevoke()
    await userEvent.click(screen.getByRole('button', { name: 'Revocar todas las sesiones' }))

    expect(await screen.findByText('Sesiones revocadas')).toBeInTheDocument()
    expect(screen.getByText(/Otros servicios pueden tardar/)).toBeInTheDocument()
    expect(sent(REVOKE)).toHaveLength(1)
  })

  it('repeats the revocation after the service was unavailable', async () => {
    const { sent } = await openUser({ [REVOKE]: [{ status: 503 }, revoked] })
    await askToRevoke()
    await userEvent.click(screen.getByRole('button', { name: 'Revocar todas las sesiones' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Repetir la solicitud' }))

    expect(await screen.findByText('Sesiones revocadas')).toBeInTheDocument()
    expect(sent(REVOKE)).toHaveLength(2)
  })

  it('keeps the changes in progress when another tab is visited', async () => {
    await openUser()
    await remove('Docente')
    await userEvent.click(screen.getByRole('tab', { name: 'Sesiones' }))
    // The button to save does not depend on the tab.
    expect(screen.getByRole('button', SAVE)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Roles y permisos' }))
    expect(within(table()).getByText('Se retirará')).toBeInTheDocument()
  })

  it('has one tab of roles and permissions: the table of roles and, below it, a card for each role with what it allows, and the permissions of this person', async () => {
    const { fetcher } = await openUser({ [READ]: answer('DOC', CUSTOM.token) })
    const panel = await screen.findByRole('tabpanel', { name: 'Roles y permisos' })

    // The roles table comes first and the cards after it, in the same tab.
    expect(await within(panel).findByText(CUSTOM.name, { selector: 'summary' })).toBeInTheDocument()
    expect(within(panel).getByRole('table', { name: 'Roles asignados' })).toBeInTheDocument()
    const heading = within(panel).getByRole('heading', { level: 3, name: 'Permisos de sus roles' })
    expect(within(panel).getByRole('table', { name: 'Roles asignados' }).compareDocumentPosition(heading)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
    expect(within(panel).getByText('Docente', { selector: 'summary' })).toBeInTheDocument()
    expect(within(panel).getByText(CUSTOM.name, { selector: 'summary' })).toBeInTheDocument()
    expect(within(panel).getByRole('region', { name: 'Identidad y acceso en Apoyo de secretaría' })).toBeInTheDocument()
    // Only her roles: the other base roles are not listed.
    expect(within(panel).queryByText('Autoridad', { selector: 'summary' })).not.toBeInTheDocument()

    expect(within(panel).getByRole('heading', { level: 3, name: 'Permisos de esta persona' })).toBeInTheDocument()
    expect(await within(panel).findByText('Esta persona no tiene denegaciones.')).toBeInTheDocument()
    expect(within(panel).getByText('Esta persona no tiene permisos directos.')).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: 'Dar el permiso' })).toBeDisabled()
    expect(fetcher.mock.calls.every(([, init]) => (init?.method ?? 'GET') === 'GET')).toBe(true)
  })

  it('gives a direct permission with the scope that was marked', async () => {
    const { sent } = await openUser({
      [GRANT]: { status: 200, body: { userId: USER, grants: [{ permission: 'aud.log.read', scopes: ['i'] }], denials: [] } },
    })
    await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Permiso' }), 'aud.log.read')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Toda la institución' }))
    await userEvent.click(screen.getByRole('button', { name: 'Dar el permiso' }))

    const granted = await screen.findByRole('region', { name: 'Permisos directos' })
    expect(await within(granted).findByRole('button', { name: /^Retirar:/ })).toBeInTheDocument()
    expect(sent(GRANT)).toEqual([{ scopes: ['i'] }])
  })

  it('denies a permission only after it is confirmed, because it closes the sessions', async () => {
    const { sent } = await openUser({
      [DENY]: { status: 200, body: { userId: USER, grants: [], denials: [{ permission: 'aud.log.read', scopes: ['i', 'h', 'p'] }] } },
    })
    await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Qué hacer' }), 'denials')
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Permiso' }), 'aud.log.read')
    await userEvent.click(screen.getByRole('button', { name: 'Denegar el permiso' }))
    expect(sent(DENY)).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }))

    expect(await screen.findByRole('button', { name: /^Quitar la denegación:/ })).toBeInTheDocument()
    expect(sent(DENY)).toEqual([{ scopes: [] }])
  })

  it('manages the account by its identifier while the service does not list the users', async () => {
    await openUser({ 'GET /v1/users': { status: 400 } }, `/users/${USER}?username=pcevallos`)
    expect(await screen.findByRole('heading', { level: 1, name: 'pcevallos' })).toBeInTheDocument()
    expect(table()).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Revocar todas las sesiones' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Apellido')).not.toBeInTheDocument()
  })

  it('says in the tab that a person with no roles has no permissions', async () => {
    await openUser({ [READ]: answer() })
    await screen.findByRole('tabpanel', { name: 'Roles y permisos' })
    expect(screen.getByText(/no tiene roles, así que todavía no tiene permisos/)).toBeInTheDocument()
  })

  it('draws the data and the tabs from the view of the user, so that a module can change them without touching the screen', async () => {
    registerSlot('test.notes', () => <p>Mis notas</p>)
    appViews.extend({
      view: 'identity.user.form',
      module: 'test-notes',
      ops: [
        { op: 'modify', target: 'surname', attrs: { label: 'Apellidos' } },
        { op: 'remove', target: 'secondName' },
        { op: 'after', target: 'username', items: [{ id: 'method-again', type: 'field', name: 'userId', widget: 'mono', label: 'Código' }] },
        { op: 'append', target: 'tabs', items: [{ id: 'notes', type: 'tab', label: 'Notas', children: [{ id: 'notes-body', type: 'widget', widget: 'test.notes' }] }] },
      ],
    })
    try {
      await openUser()
      expect(await screen.findByLabelText('Apellidos')).toHaveValue('Cevallos')
      expect(screen.queryByLabelText('Segundo nombre')).not.toBeInTheDocument()
      expect(screen.getByText('Código', { selector: 'dt' }).nextElementSibling).toHaveTextContent(USER)
      await userEvent.click(screen.getByRole('tab', { name: 'Notas' }))
      expect(within(screen.getByRole('tabpanel', { name: 'Notas' })).getByText('Mis notas')).toBeInTheDocument()
    } finally {
      appViews.withdraw('test-notes')
      unregisterSlot('test.notes')
    }
  })

  it('draws what a person changed in the view from Configuración: a hidden field is not drawn and a renamed one has its new label', async () => {
    customizations.add({
      view: 'identity.user.form',
      name: 'Cambios de prueba',
      ops: [
        { op: 'modify', target: 'surname', attrs: { invisible: true } },
        { op: 'modify', target: 'firstName', attrs: { label: 'Nombres' } },
      ],
    })
    try {
      await openUser()
      expect(await screen.findByLabelText('Nombres')).toHaveValue('Patricia')
      expect(screen.queryByLabelText('Apellido')).not.toBeInTheDocument()
    } finally {
      customizations.clear()
    }
  })

  it('says when the institution does not have the user', async () => {
    await openUser({ [READ]: { status: 404 } })
    expect(await screen.findByText('Usuario no encontrado')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Acciones' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a los usuarios' })).toHaveAttribute('href', '/users')
  })

  it('says it too when the list does not have the user', async () => {
    await openUser({ 'GET /v1/users': { status: 200, body: { users: [PEOPLE[0]] } } })
    expect(await screen.findByText('Usuario no encontrado')).toBeInTheDocument()
  })
})
