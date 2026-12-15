import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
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


  it('shows a generic error when the sign-in fails', async () => {
    const fake = createFakeAuthClient()
    fake.client.completeSignIn.mockRejectedValue(new Error('invalid_grant'))
    renderApp(fake, { path: '/callback' })

    expect(await screen.findByRole('heading', { name: 'No pudimos iniciar su sesión' })).toBeInTheDocument()
    expect(screen.queryByText(/invalid_grant/)).not.toBeInTheDocument()
  })

})

describe('navigation by role', () => {




  it('offers the help at the foot of every application, also on small screens', async () => {
    await signedIn(['DOC'], '/classrooms')
    const [side, bottom] = screen.getAllByRole('navigation', { name: 'Opciones de Mis aulas' })
    expect(within(side!).getAllByRole('link').at(-1)).toHaveAttribute('href', '/help')

    await userEvent.click(within(bottom!).getByRole('button', { name: 'Más' }))
    expect(within(bottom!).getByRole('link', { name: 'Ayuda' })).toHaveAttribute('href', '/help')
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


  it('opens the home page with the greeting, the name and the role', async () => {
    await signedIn(['ADM'], '/', { name: 'María López' })

    expect(await screen.findByRole('heading', { name: /^Buen.*, María López$/ })).toBeInTheDocument()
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
    expect(await tiles()).toEqual(['/help'])
  })
})

describe('guards', () => {

  it('suggests changing role when another role of the person has the section', async () => {
    // The active role is the first one (ADM), and only DOC has the classrooms.
    await signedIn(['DOC', 'ADM'], '/classrooms')
    expect(await screen.findByText(/cambia a otro de sus roles/)).toBeInTheDocument()
  })

  it('does not show a section of an optional module that is not active', async () => {
    await signedIn(['ADM'], '/billing')
    expect(await screen.findByRole('heading', { name: 'No tiene permiso para esta sección' })).toBeInTheDocument()
  })

  it('shows "not found" for an unknown path', async () => {
    await signedIn(['DOC'], '/no-existe')
    expect(await screen.findByRole('heading', { name: 'No encontramos esta página' })).toBeInTheDocument()
  })

  it('does not open the shell for a platform account', async () => {
    const fake = createFakeAuthClient({ session: session(['PLT_ADMIN']), returnTo: '/' })
    renderApp(fake, { path: '/callback' })
    expect(await screen.findByRole('heading', { name: 'Su cuenta es de la plataforma' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('does not open the shell without institution or role', async () => {
    const fake = createFakeAuthClient({
      session: session(['ADM'], { tid: undefined }),
      returnTo: '/',
    })
    renderApp(fake, { path: '/callback' })
    expect(await screen.findByRole('heading', { name: 'Su cuenta no tiene acceso' })).toBeInTheDocument()
  })
})

describe('session', () => {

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
    renderApp(createFakeAuthClient(), { path: '/signed-out' })
    expect(screen.getByRole('heading', { name: 'Sesión cerrada' })).toBeInTheDocument()
  })

  it('shows what the session knows in the profile, and no personal data', async () => {
    await signedIn(['DOC', 'REP'], '/profile')
    expect(await screen.findByRole('heading', { name: 'Mi perfil' })).toBeInTheDocument()
    expect(screen.getByText('user-1')).toBeInTheDocument()
    expect(screen.getByText('Cuenta propia de la institución')).toBeInTheDocument()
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
    expect(await screen.findByRole('heading', { name: 'Cobros' })).toBeInTheDocument()
  })
})
