import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { messages } from '@/i18n/es-EC'
import { createFakeAuthClient, session } from '@/test/fakeAuthClient'
import { renderApp } from '@/test/renderApp'

/** The title of the home page: the greeting changes with the hour. */
const GREETING = /^Buen(os días|as tardes|as noches)/
const CUSTOM = 'CUSTOM:3f2b8c1e-5a4d-4e7b-9c0a-1b2c3d4e5f60'

/** Signs in through the callback, as the browser does after Keycloak. */
async function signedIn(roles: string[], path = '/', extra = {}) {
  const fake = createFakeAuthClient({
    session: session(roles, extra),
    returnTo: path,
  })
  renderApp(fake, { path: '/callback' })
  await screen.findByRole('banner')
  return fake
}

/** The tiles of the launcher, by address. */
const launcher = async () => within(await screen.findByRole('region', { name: 'Aplicaciones' }))
const tiles = async () => (await launcher()).getAllByRole('link').map((link) => link.getAttribute('href'))

/** The side bar of an application. The first one is the one of wide screens. */
const sideNav = (app: string) => screen.getAllByRole('navigation', { name: `Opciones de ${app}` })[0]!

describe('sign-in', () => {
  it('shows the entry page and starts the sign-in with the page that was asked for', async () => {
    const fake = createFakeAuthClient()
    renderApp(fake, { path: '/users' })

    expect(screen.getByRole('heading', { name: 'Portal de gestión escolar' })).toBeInTheDocument()
    expect(screen.getByText('Unidad Educativa de Prueba')).toBeInTheDocument()

    await userEvent.click(await screen.findByRole('button', { name: 'Iniciar sesión' }))
    expect(fake.client.signIn).toHaveBeenCalledWith('/users', 'method-1')
  })

  it('opens the page of the callback once and shows the application', async () => {
    const fake = createFakeAuthClient({
      session: session(['ADM']),
      returnTo: '/users',
    })
    renderApp(fake, { path: '/callback' })

    // The page loads in two lazy steps, and the heading that shows first can be replaced by the one of
    // the loaded page: look it up again until it stays instead of keeping a node that may be gone.
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Usuarios' })).toBeInTheDocument())
    expect(fake.client.completeSignIn).toHaveBeenCalledTimes(1)
  })

  it('shows a generic error when the sign-in fails', async () => {
    const fake = createFakeAuthClient()
    fake.client.completeSignIn.mockRejectedValue(new Error('invalid_grant'))
    renderApp(fake, { path: '/callback' })

    await waitFor(() => expect(screen.getByRole('heading', { name: 'No pudimos iniciar su sesión' })).toBeInTheDocument())
    expect(screen.queryByText(/invalid_grant/)).not.toBeInTheDocument()
  })

  it('resumes the session after a reload when the browser had one', async () => {
    const fake = createFakeAuthClient()
    fake.client.canResume.mockReturnValue(true)
    // AuthProvider reads the real address, which MemoryRouter does not change.
    window.history.pushState({}, '', '/users')
    renderApp(fake, { path: '/users' })

    expect(screen.getByText('Verificando su sesión…')).toBeInTheDocument()
    expect(fake.client.resume).toHaveBeenCalledOnce()
  })
})

describe('navigation by role', () => {
  it('shows an administrator the applications of administration, without a side bar', async () => {
    await signedIn(['ADM'])
    expect(await tiles()).toEqual([
      '/users',
      '/modules',
      '/settings',
      '/integrations',
      '/audit',
      '/help',
    ])
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('shows a teacher the classroom applications and not the administration ones', async () => {
    await signedIn(['DOC'])
    expect(await tiles()).toContain('/classrooms')
    expect(await tiles()).not.toContain('/users')
  })

  it('shows inside an application its own options and the way back', async () => {
    await signedIn(['ADM'], '/users')
    const nav = within(sideNav('Usuarios'))
    expect(nav.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/users',
      '/help',
    ])
    expect(nav.queryByRole('link', { name: 'Métodos de acceso' })).not.toBeInTheDocument()

    // The way back is the button of the header, named after the application.
    expect(nav.queryByRole('link', { name: 'Aplicaciones' })).not.toBeInTheDocument()
    await userEvent.click(within(screen.getByRole('banner')).getByRole('link', { name: /^Usuarios/ }))
    await waitFor(() => expect(screen.getByRole('heading', { name: GREETING })).toBeInTheDocument())
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('puts the collapse button first in the side bar and does not repeat the name of the application there', async () => {
    await signedIn(['ADM'], '/users')
    const side = sideNav('Usuarios')
    const [first] = within(side).getAllByRole('button')
    expect(first).toHaveAccessibleName('Contraer menú')
    expect(side.firstElementChild).toBe(first)
    // Only the option "Usuarios" is there, not a second title with the name of the application.
    expect(within(side).getAllByText('Usuarios')).toHaveLength(1)
  })

  it('offers the help at the foot of every application, also on small screens', async () => {
    await signedIn(['DOC'], '/classrooms')
    const [side, bottom] = screen.getAllByRole('navigation', { name: 'Opciones de Mis aulas' })
    expect(within(side!).getAllByRole('link').at(-1)).toHaveAttribute('href', '/help')

    await userEvent.click(within(bottom!).getByRole('button', { name: 'Más' }))
    expect(within(bottom!).getByRole('link', { name: 'Ayuda' })).toHaveAttribute('href', '/help')
  })

  it('has the roles, the permissions, the views, the server actions and the access of support among the options of Configuración', async () => {
    await signedIn(['ADM'], '/settings')
    const nav = within(sideNav('Configuración'))
    expect(nav.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/settings',
      '/settings/periods',
      '/settings/roles',
      '/settings/permissions',
      '/settings/access-methods',
      '/settings/views',
      '/settings/server-actions',
      '/settings/support',
      '/help',
    ])
  })

  it('has the records, the integrity and the alerts among the options of Auditoría', async () => {
    await signedIn(['ADM'], '/audit')
    const nav = within(sideNav('Auditoría'))
    expect(nav.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/audit',
      '/audit/integrity',
      '/audit/alerts',
      '/audit/access-report',
      '/audit/breaches',
      '/help',
    ])
  })

  it('has the connections and the deliveries among the options of Integraciones', async () => {
    await signedIn(['ADM'], '/integrations')
    const nav = within(sideNav('Integraciones'))
    expect(nav.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/integrations',
      '/integrations/deliveries',
      '/help',
    ])
  })

  it('collapses the side bar, keeps the names and remembers the choice', async () => {
    await signedIn(['ADM'], '/users')
    await userEvent.click(screen.getByRole('button', { name: 'Contraer menú' }))

    expect(within(sideNav('Usuarios')).getByRole('link', { name: 'Usuarios' })).toHaveAttribute('title', 'Usuarios')
    expect(window.localStorage.getItem('mp.nav-collapsed')).toBe('1')

    await userEvent.click(screen.getByRole('button', { name: 'Expandir menú' }))
    expect(screen.getByRole('button', { name: 'Contraer menú' })).toBeInTheDocument()
  })

  it('gives an application without its own options a summary', async () => {
    await signedIn(['DOC'], '/classrooms')
    expect(within(sideNav('Mis aulas')).getByRole('link', { name: 'Resumen' })).toBeInTheDocument()
  })

  it('shows the institution and the active role in the header', async () => {
    await signedIn(['DOC'])
    const header = screen.getByRole('banner')
    expect(within(header).getByText('Unidad Educativa de Prueba')).toBeInTheDocument()
    expect(within(header).getByRole('button', { name: /Rol activo: Docente/ })).toBeInTheDocument()
  })

  it('inside an application the header has no project or institution, only the way back with the name of the application', async () => {
    await signedIn(['ADM'], '/users')
    const header = screen.getByRole('banner')
    const back = within(header).getByRole('link', { name: 'Usuarios, volver a las aplicaciones' })
    expect(back).toHaveAttribute('href', '/')
    // The icon of the application, and the arrow that takes its place under the pointer.
    expect(back.querySelector('svg:not(.lucide-chevron-left)')).toBeInTheDocument()
    expect(back.querySelector('.lucide-chevron-left')).toHaveClass('hidden', 'group-hover:block')
    expect(within(header).queryByText('Unidad Educativa de Prueba')).not.toBeInTheDocument()
    expect(within(header).queryByText(messages.appName)).not.toBeInTheDocument()
    expect(within(header).getByRole('button', { name: /Rol activo: Administrador/ })).toBeInTheDocument()
    expect(within(header).getByRole('link', { name: 'Notificaciones' })).toBeInTheDocument()
  })

  it('brings the institution back to the header when the person returns to the applications', async () => {
    await signedIn(['ADM'], '/users')
    await userEvent.click(within(screen.getByRole('banner')).getByRole('link', { name: /volver a las aplicaciones/ }))
    await launcher()
    expect(within(screen.getByRole('banner')).getByText('Unidad Educativa de Prueba')).toBeInTheDocument()
  })

  it('offers debug mode in the user menu, under its own divider, only to the administrator', async () => {
    await signedIn(['ADM', 'DOC'])
    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    expect(screen.getByText('Modo debug')).toBeInTheDocument()
    const debug = screen.getByRole('switch', { name: 'Mostrar datos técnicos' })
    expect(debug).not.toBeChecked()
    await userEvent.click(debug)
    expect(debug).toBeChecked()
    expect(window.localStorage.getItem('mp.debug')).toBe('1')

    // The choice is remembered, but it has no effect for a role that may not use it.
    await userEvent.click(screen.getByRole('radio', { name: 'Docente' }))
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    expect(screen.queryByText('Modo debug')).not.toBeInTheDocument()
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  })

  it('marks the header with the active role, by name and not only by colour', async () => {
    await signedIn(['ADM', 'DOC'])
    expect(screen.getByRole('banner')).toHaveAttribute('data-role', 'ADM')

    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    await userEvent.click(screen.getByRole('radio', { name: 'Docente' }))

    expect(screen.getByRole('banner')).toHaveAttribute('data-role', 'DOC')
    expect(within(screen.getByRole('main')).getByText('Docente')).toBeInTheDocument()
  })

  it('shows the corner of the role, as decoration, and changes its icon with the role', async () => {
    await signedIn(['ADM', 'DOC'])
    const corner = () => screen.getByRole('banner').querySelector('[data-role-corner]')!
    expect(corner()).toHaveAttribute('aria-hidden', 'true')
    expect(corner().querySelector('.lucide-shield-check')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    await userEvent.click(screen.getByRole('radio', { name: 'Docente' }))

    expect(corner().querySelector('.lucide-book-open')).toBeInTheDocument()
  })

  it('gives every custom role the same neutral mark', async () => {
    await signedIn([CUSTOM])
    expect(screen.getByRole('banner')).toHaveAttribute('data-role', 'CUSTOM')
  })

  it('changes the applications when the role changes, and goes to the home page', async () => {
    await signedIn(['ADM', 'DOC'], '/users')
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Usuarios' })).toBeInTheDocument())

    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    await userEvent.click(screen.getByRole('radio', { name: 'Docente' }))

    await waitFor(() => expect(screen.getByRole('heading', { name: GREETING })).toBeInTheDocument())
    expect(await tiles()).toContain('/classrooms')
    expect(await tiles()).not.toContain('/users')
  })

  it('opens the home page with the greeting, the name and the role', async () => {
    await signedIn(['ADM'], '/', { name: 'María López' })

    await waitFor(() => expect(screen.getByRole('heading', { name: /^Buen.*, María López$/ })).toBeInTheDocument())
    expect(within(screen.getByRole('main')).getByText('Administrador de la institución')).toBeInTheDocument()
  })

  it('greets without a name when the session has none', async () => {
    await signedIn(['DOC'])
    expect(await screen.findByRole('heading', { name: GREETING })).not.toHaveTextContent(',')
  })

  it('leaves the institution and the change of role to the header, not to the home page', async () => {
    await signedIn(['ADM', 'DOC'])
    await launcher()

    expect(screen.getAllByText('Unidad Educativa de Prueba')).toHaveLength(1)
    expect(screen.queryByRole('combobox', { name: 'Cambiar de rol' })).not.toBeInTheDocument()
  })

  it('searches the applications without caring for accents or capitals', async () => {
    await signedIn(['DOC'])
    const search = await screen.findByRole('searchbox', { name: 'Buscar una aplicación' })

    await userEvent.type(search, 'ASISTENCIA')
    expect(await tiles()).toEqual(['/attendance'])

    await userEvent.clear(search)
    await userEvent.type(search, 'cierre del ano')
    expect(await tiles()).toEqual(['/classrooms'])
  })

  it('says so when no application matches, and Escape brings them all back', async () => {
    await signedIn(['DOC'])
    const search = await screen.findByRole('searchbox', { name: 'Buscar una aplicación' })

    await userEvent.type(search, 'zzz')
    expect(screen.getByRole('status')).toHaveTextContent('Ninguna aplicación coincide con «zzz».')

    await userEvent.keyboard('{Escape}')
    expect(search).toHaveValue('')
    expect(await tiles()).toContain('/classrooms')
  })

  it('jumps to the search with the slash key, but not while typing in a field', async () => {
    await signedIn(['DOC'])
    const search = await screen.findByRole('searchbox', { name: 'Buscar una aplicación' })
    expect(search).not.toHaveFocus()

    await userEvent.keyboard('/')
    expect(search).toHaveFocus()
    expect(search).toHaveValue('')

    await userEvent.keyboard('a/b')
    expect(search).toHaveValue('a/b')
  })

  it('opens the notifications from the bell of the header, for every role', async () => {
    await signedIn(['DOC'])
    const bell = () => within(screen.getByRole('banner')).getByRole('link', { name: 'Notificaciones' })

    await userEvent.click(bell())

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Notificaciones' })).toBeInTheDocument())
    expect(bell()).toHaveAttribute('aria-current', 'page')
  })

  it('does not offer a role selector to a person with one role', async () => {
    await signedIn(['DOC'])
    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
  })

  it('gives a custom role only the common applications', async () => {
    await signedIn([CUSTOM])
    expect(await tiles()).toEqual(['/help'])
  })
})

describe('guards', () => {
  it('denies a section that the role does not have, without revealing data', async () => {
    await signedIn(['DOC'], '/users')
    await waitFor(() => expect(screen.getByRole('heading', { name: 'No tiene permiso para esta sección' })).toBeInTheDocument())
    expect(screen.queryByText(/otros de sus roles|cambia a otro/i)).not.toBeInTheDocument()
  })

  it('suggests changing role when another role of the person has the section', async () => {
    // The active role is the first one (ADM), and only DOC has the classrooms.
    await signedIn(['DOC', 'ADM'], '/classrooms')
    await waitFor(() => expect(screen.getByText(/cambia a otro de sus roles/)).toBeInTheDocument())
  })

  it('does not show a section of an optional module that is not active', async () => {
    await signedIn(['ADM'], '/billing')
    await waitFor(() => expect(screen.getByRole('heading', { name: 'No tiene permiso para esta sección' })).toBeInTheDocument())
  })

  it('shows "not found" for an unknown path', async () => {
    await signedIn(['DOC'], '/no-existe')
    await waitFor(() => expect(screen.getByRole('heading', { name: 'No encontramos esta página' })).toBeInTheDocument())
  })

  it('does not open the shell for a platform account', async () => {
    const fake = createFakeAuthClient({ session: session(['PLT_ADMIN']), returnTo: '/' })
    renderApp(fake, { path: '/callback' })
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Su cuenta es de la plataforma' })).toBeInTheDocument())
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('does not open the shell without institution or role', async () => {
    const fake = createFakeAuthClient({
      session: session(['ADM'], { tid: undefined }),
      returnTo: '/',
    })
    renderApp(fake, { path: '/callback' })
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Su cuenta no tiene acceso' })).toBeInTheDocument())
  })
})

describe('session', () => {
  it('shows the expired session and signs in again on the same page', async () => {
    const fake = await signedIn(['ADM'], '/users')
    act(() => fake.expire())

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Su sesión ha vencido' })).toBeInTheDocument())
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión de nuevo' }))
    expect(fake.client.signIn).toHaveBeenCalledWith('/users', undefined)
  })

  it('updates the roles when the token is renewed', async () => {
    const fake = await signedIn(['ADM'])
    act(() => fake.renew(session(['DOC'])))
    expect(await (await launcher()).findByRole('link', { name: /Mis aulas/ })).toBeInTheDocument()
  })

  it('signs out from the user menu', async () => {
    const fake = await signedIn(['DOC'])
    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(fake.client.signOut).toHaveBeenCalled()
  })

  it('explains that the session cannot be checked offline, and offers the sign-in error once the network returns', async () => {
    const fake = createFakeAuthClient()
    fake.client.canResume.mockReturnValue(true)
    fake.client.resume.mockRejectedValue(new Error('offline'))
    const online = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false)
    window.history.pushState({}, '', '/classrooms')

    renderApp(fake, { path: '/classrooms' })

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Sin conexión' })).toBeInTheDocument())
    expect(
      screen.getByText('No pudimos verificar su sesión porque este equipo no tiene conexión. Revise la red y vuelva a intentar.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'No pudimos iniciar su sesión' })).not.toBeInTheDocument()

    online.mockReturnValue(true)
    act(() => {
      window.dispatchEvent(new Event('online'))
    })
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'No pudimos iniciar su sesión' })).toBeInTheDocument(),
    )
  })

  it('shows the signed-out page', () => {
    renderApp(createFakeAuthClient(), { path: '/signed-out' })
    expect(screen.getByRole('heading', { name: 'Sesión cerrada' })).toBeInTheDocument()
  })

  it('shows what the session knows in the profile, and no personal data', async () => {
    await signedIn(['DOC', 'REP'], '/profile')
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Mi perfil' })).toBeInTheDocument())
    expect(screen.getByText('user-1')).toBeInTheDocument()
    expect(screen.getByText('Cuenta propia de la institución')).toBeInTheDocument()
  })

  it('takes "Mi perfil" to the person\'s own sheet in the users application, and to the page of the session for a role without it', async () => {
    await signedIn(['ADM', 'DOC'])
    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    expect(screen.getByRole('link', { name: 'Mi perfil' })).toHaveAttribute('href', '/users/user-1')

    await userEvent.click(screen.getByRole('radio', { name: 'Docente' }))
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    expect(screen.getByRole('link', { name: 'Mi perfil' })).toHaveAttribute('href', '/profile')
  })
})

describe('configuration', () => {
  it('opens an optional section when its module is active', async () => {
    const fake = createFakeAuthClient({ session: session(['ADM']), returnTo: '/billing' })
    renderApp(fake, {
      path: '/callback',
      config: {
        institutionName: null,
        activeModules: ['MOD-09'],
        apiBaseUrl: '/api',
      },
    })
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Cobros' })).toBeInTheDocument())
  })
})
