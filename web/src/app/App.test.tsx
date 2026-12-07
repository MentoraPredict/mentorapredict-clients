import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeAuthClient, session } from '@/test/fakeAuthClient'
import { renderApp } from '@/test/renderApp'

const CUSTOM = 'CUSTOM:3f2b8c1e-5a4d-4e7b-9c0a-1b2c3d4e5f60'

/** Signs in through the callback, as the browser does after Keycloak. */
async function signedIn(roles: string[], path = '/', extra = {}) {
  const fake = createFakeAuthClient({
    status: 'signed-in',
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
    renderApp(fake, { path: '/usuarios' })

    expect(screen.getByRole('heading', { name: 'Portal de gestión escolar' })).toBeInTheDocument()
    expect(screen.getByText('Unidad Educativa de Prueba')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(fake.client.signIn).toHaveBeenCalledWith('/usuarios')
  })

  it('opens the page of the callback once and shows the application', async () => {
    const fake = createFakeAuthClient({
      status: 'signed-in',
      session: session(['ADM']),
      returnTo: '/usuarios',
    })
    renderApp(fake, { path: '/callback' })

    expect(await screen.findByRole('heading', { name: 'Usuarios y roles' })).toBeInTheDocument()
    expect(fake.client.completeSignIn).toHaveBeenCalledTimes(1)
  })

  it('shows a generic error when the sign-in fails', async () => {
    const fake = createFakeAuthClient()
    fake.client.completeSignIn.mockRejectedValue(new Error('invalid_grant'))
    renderApp(fake, { path: '/callback' })

    expect(await screen.findByRole('heading', { name: 'No pudimos iniciar su sesión' })).toBeInTheDocument()
    expect(screen.queryByText(/invalid_grant/)).not.toBeInTheDocument()
  })

  it('goes back to the entry page when a silent attempt finds no session', async () => {
    const fake = createFakeAuthClient({ status: 'login-required', returnTo: '/usuarios' })
    renderApp(fake, { path: '/callback' })

    await screen.findByRole('heading', { name: 'Portal de gestión escolar' })
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(fake.client.signIn).toHaveBeenCalledWith('/usuarios')
  })

  it('asks the identity provider again after a reload when the tab had a session', async () => {
    const fake = createFakeAuthClient()
    fake.client.canResume.mockReturnValue(true)
    // The provider reads the real address, which MemoryRouter does not change.
    window.history.pushState({}, '', '/usuarios')
    renderApp(fake, { path: '/usuarios' })

    expect(screen.getByText('Verificando su sesión…')).toBeInTheDocument()
    expect(fake.client.signIn).toHaveBeenCalledWith('/usuarios', { silent: true })
  })
})

describe('navigation by role', () => {
  it('shows an administrator the applications of administration, without a side bar', async () => {
    await signedIn(['ADM'])
    expect(await tiles()).toEqual([
      '/usuarios',
      '/metodos-de-acceso',
      '/configuracion',
      '/ayuda',
    ])
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('shows a teacher the classroom applications and not the administration ones', async () => {
    await signedIn(['DOC'])
    expect(await tiles()).toContain('/aulas')
    expect(await tiles()).not.toContain('/usuarios')
  })

  it('shows inside an application its own options and the way back', async () => {
    await signedIn(['ADM'], '/usuarios')
    const nav = within(sideNav('Usuarios y roles'))
    expect(nav.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/',
      '/usuarios',
      '/usuarios/crear-cuenta',
      '/usuarios/crear-cuenta-local',
      '/usuarios/roles',
      '/usuarios/asignar-roles',
      '/usuarios/sesiones',
      '/usuarios/permisos',
      '/usuarios/soporte',
      '/ayuda',
    ])
    expect(nav.queryByRole('link', { name: 'Métodos de acceso' })).not.toBeInTheDocument()

    await userEvent.click(nav.getByRole('link', { name: 'Aplicaciones' }))
    expect(await screen.findByRole('heading', { name: 'Inicio' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('offers the help at the foot of every application, also on small screens', async () => {
    await signedIn(['DOC'], '/aulas')
    const [side, bottom] = screen.getAllByRole('navigation', { name: 'Opciones de Mis aulas' })
    expect(within(side!).getAllByRole('link').at(-1)).toHaveAttribute('href', '/ayuda')

    await userEvent.click(within(bottom!).getByRole('button', { name: 'Más' }))
    expect(within(bottom!).getByRole('link', { name: 'Ayuda' })).toHaveAttribute('href', '/ayuda')
  })

  it('collapses the side bar, keeps the names and remembers the choice', async () => {
    await signedIn(['ADM'], '/usuarios')
    await userEvent.click(screen.getByRole('button', { name: 'Contraer menú' }))

    expect(within(sideNav('Usuarios y roles')).getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute('title', 'Crear cuenta')
    expect(window.localStorage.getItem('mp.nav-collapsed')).toBe('1')

    await userEvent.click(screen.getByRole('button', { name: 'Expandir menú' }))
    expect(screen.getByRole('button', { name: 'Contraer menú' })).toBeInTheDocument()
  })

  it('gives an application without its own options a summary', async () => {
    await signedIn(['DOC'], '/aulas')
    expect(within(sideNav('Mis aulas')).getByRole('link', { name: 'Resumen' })).toBeInTheDocument()
  })

  it('shows the institution and the active role in the header', async () => {
    await signedIn(['DOC'])
    const header = screen.getByRole('banner')
    expect(within(header).getByText('Unidad Educativa de Prueba')).toBeInTheDocument()
    expect(within(header).getByRole('button', { name: /Rol activo: Docente/ })).toBeInTheDocument()
  })

  it('marks the header with the active role, by name and not only by colour', async () => {
    await signedIn(['ADM', 'DOC'])
    expect(screen.getByRole('banner')).toHaveAttribute('data-role', 'ADM')

    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    await userEvent.click(screen.getByRole('radio', { name: 'Docente' }))

    expect(screen.getByRole('banner')).toHaveAttribute('data-role', 'DOC')
    expect(screen.getByText('Rol activo: Docente', { exact: false })).toBeInTheDocument()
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
    await signedIn(['ADM', 'DOC'], '/usuarios')
    expect(await screen.findByRole('heading', { name: 'Usuarios y roles' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    await userEvent.click(screen.getByRole('radio', { name: 'Docente' }))

    expect(await screen.findByRole('heading', { name: 'Inicio' })).toBeInTheDocument()
    expect(await tiles()).toContain('/aulas')
    expect(await tiles()).not.toContain('/usuarios')
  })

  it('opens the notifications from the bell of the header, for every role', async () => {
    await signedIn(['DOC'])
    const bell = () => within(screen.getByRole('banner')).getByRole('link', { name: 'Notificaciones' })

    await userEvent.click(bell())

    expect(await screen.findByRole('heading', { name: 'Notificaciones' })).toBeInTheDocument()
    expect(bell()).toHaveAttribute('aria-current', 'page')
  })

  it('does not offer a role selector to a person with one role', async () => {
    await signedIn(['DOC'])
    await userEvent.click(screen.getByRole('button', { name: /Abrir el menú de usuario/ }))
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
  })

  it('gives a custom role only the common applications', async () => {
    await signedIn([CUSTOM])
    expect(await tiles()).toEqual(['/ayuda'])
  })
})

describe('guards', () => {
  it('denies a section that the role does not have, without revealing data', async () => {
    await signedIn(['DOC'], '/usuarios')
    expect(await screen.findByRole('heading', { name: 'No tiene permiso para esta sección' })).toBeInTheDocument()
    expect(screen.queryByText(/otros de sus roles|cambia a otro/i)).not.toBeInTheDocument()
  })

  it('suggests changing role when another role of the person has the section', async () => {
    // The active role is the first one (ADM), and only DOC has the classrooms.
    await signedIn(['DOC', 'ADM'], '/aulas')
    expect(await screen.findByText(/cambia a otro de sus roles/)).toBeInTheDocument()
  })

  it('does not show a section of an optional module that is not active', async () => {
    await signedIn(['ADM'], '/cobros')
    expect(await screen.findByRole('heading', { name: 'No tiene permiso para esta sección' })).toBeInTheDocument()
  })

  it('shows "not found" for an unknown path', async () => {
    await signedIn(['DOC'], '/no-existe')
    expect(await screen.findByRole('heading', { name: 'No encontramos esta página' })).toBeInTheDocument()
  })

  it('does not open the shell for a platform account', async () => {
    const fake = createFakeAuthClient({ status: 'signed-in', session: session(['PLT_ADMIN']), returnTo: '/' })
    renderApp(fake, { path: '/callback' })
    expect(await screen.findByRole('heading', { name: 'Su cuenta es de la plataforma' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('does not open the shell without institution or role', async () => {
    const fake = createFakeAuthClient({
      status: 'signed-in',
      session: session(['ADM'], { tid: undefined }),
      returnTo: '/',
    })
    renderApp(fake, { path: '/callback' })
    expect(await screen.findByRole('heading', { name: 'Su cuenta no tiene acceso' })).toBeInTheDocument()
  })
})

describe('session', () => {
  it('shows the expired session and signs in again on the same page', async () => {
    const fake = await signedIn(['ADM'], '/usuarios')
    act(() => fake.expire())

    expect(await screen.findByRole('heading', { name: 'Su sesión ha vencido' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión de nuevo' }))
    expect(fake.client.signIn).toHaveBeenCalledWith('/usuarios')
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

  it('shows the signed-out page', () => {
    renderApp(createFakeAuthClient(), { path: '/sesion-cerrada' })
    expect(screen.getByRole('heading', { name: 'Sesión cerrada' })).toBeInTheDocument()
  })

  it('shows what the session knows in the profile, and no personal data', async () => {
    await signedIn(['DOC', 'REP'], '/perfil')
    expect(await screen.findByRole('heading', { name: 'Mi perfil' })).toBeInTheDocument()
    expect(screen.getByText('user-1')).toBeInTheDocument()
    expect(screen.getByText('Cuenta propia de la institución')).toBeInTheDocument()
  })
})

describe('configuration', () => {
  it('opens an optional section when its module is active', async () => {
    const fake = createFakeAuthClient({ status: 'signed-in', session: session(['ADM']), returnTo: '/cobros' })
    renderApp(fake, {
      path: '/callback',
      config: {
        oidc: { issuer: 'http://keycloak.test', clientId: 'mentora-web' },
        institutionName: null,
        activeModules: ['MOD-09'],
        apiBaseUrl: '/api',
      },
    })
    expect(await screen.findByRole('heading', { name: 'Cobros' })).toBeInTheDocument()
  })
})
