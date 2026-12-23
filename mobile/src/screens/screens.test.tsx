import { fireEvent, screen } from '@testing-library/react-native'
import { resolveDestination } from '@/navigation/apps'
import { renderSignedIn } from '@/test/renderSignedIn'
import { AppScreen } from './AppScreen'
import { HomeScreen } from './HomeScreen'

const mockRouter = { push: jest.fn(), replace: jest.fn(), navigate: jest.fn(), dismissTo: jest.fn() }
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }))

function usersApp() {
  const destination = resolveDestination(['usuarios'], 'ADM')
  if (destination.kind !== 'page') throw new Error('The administrator has no users application.')
  return <AppScreen app={destination.app} page={destination.page} />
}

beforeEach(() => jest.clearAllMocks())

describe('home', () => {
  it('shows only the applications of a teacher, with the common bar and no side rail', async () => {
    await renderSignedIn(<HomeScreen />, ['DOC'])
    expect(await screen.findByText('Rol activo: Docente')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Mis aulas' })).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Asistencia' })).toBeOnTheScreen()
    expect(screen.queryByText('Usuarios')).not.toBeOnTheScreen()
    for (const name of ['Inicio', 'Buscar', 'Más', 'Notificaciones']) expect(screen.getByRole('button', { name })).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: /Mostrar las opciones/ })).not.toBeOnTheScreen()
  })

  it('says when a role has no applications on a phone yet', async () => {
    await renderSignedIn(<HomeScreen />, ['AUT'])
    expect(await screen.findByText('Todavía no hay aplicaciones para su rol')).toBeOnTheScreen()
  })

  it('keeps the home page below the search', async () => {
    await renderSignedIn(<HomeScreen />)
    await fireEvent.press(await screen.findByRole('button', { name: 'Buscar' }))
    expect(mockRouter.push).toHaveBeenCalledWith('/buscar')
  })

  it('opens the notifications from the bell of the header', async () => {
    await renderSignedIn(<HomeScreen />, ['DOC'])
    await fireEvent.press(await screen.findByRole('button', { name: 'Notificaciones' }))
    expect(mockRouter.push).toHaveBeenCalledWith('/notificaciones')
  })

  it('offers the account, the information, the help and the sign-out in "Más"', async () => {
    await renderSignedIn(<HomeScreen />)
    await fireEvent.press(await screen.findByRole('button', { name: 'Más' }))
    for (const name of ['Mi cuenta', 'Acerca de la app', 'Cerrar sesión']) expect(screen.getByRole('button', { name })).toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('button', { name: 'Acerca de la app' }))
    expect(mockRouter.push).toHaveBeenCalledWith('/acerca')
  })

  it('opens an application', async () => {
    await renderSignedIn(<HomeScreen />)
    await fireEvent.press(await screen.findByRole('button', { name: 'Usuarios' }))
    expect(mockRouter.push).toHaveBeenCalledWith('/usuarios')
  })

  it('changes the active role from the menu', async () => {
    await renderSignedIn(<HomeScreen />, ['ADM', 'DOC'])
    await fireEvent.press(await screen.findByRole('button', { name: /Abrir el menú de usuario/ }))
    await fireEvent.press(screen.getByRole('radio', { name: 'Docente' }))
    expect(screen.getByText('Rol activo: Docente')).toBeOnTheScreen()
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/')
  })
})

describe('inside an application', () => {
  it('has its options in a side rail that expands and collapses', async () => {
    await renderSignedIn(usersApp())
    await fireEvent.press(await screen.findByRole('button', { name: 'Mostrar las opciones de Usuarios' }))
    // The open panel shows the names of the options, with the one that is open marked.
    expect(screen.getByRole('button', { name: 'Resumen' })).toBeSelected()
    // The summary of the application lists the option too: the panel is drawn before it.
    const [inPanel] = screen.getAllByRole('button', { name: 'Revocar sesiones' })
    await fireEvent.press(inPanel!)
    expect(mockRouter.replace).toHaveBeenCalledWith('/usuarios/sesiones')
    expect(screen.getByRole('button', { name: 'Mostrar las opciones de Usuarios' })).toBeOnTheScreen()
  })

  it('shows who is signed in in the menu of the header', async () => {
    await renderSignedIn(usersApp())
    await fireEvent.press(await screen.findByRole('button', { name: /Abrir el menú de usuario/ }))
    expect(screen.getByText('María López')).toBeOnTheScreen()
  })

  it('has breadcrumbs that lead home', async () => {
    await renderSignedIn(usersApp())
    expect(await screen.findByLabelText('Está en Usuarios')).toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('link', { name: 'Inicio' }))
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/')
  })

  it('keeps the common bar', async () => {
    await renderSignedIn(usersApp())
    await fireEvent.press(await screen.findByRole('button', { name: 'Inicio' }))
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/')
    await fireEvent.press(screen.getByRole('button', { name: 'Notificaciones' }))
    expect(mockRouter.replace).toHaveBeenCalledWith('/notificaciones')
    await fireEvent.press(screen.getByRole('button', { name: 'Más' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Ayuda' }))
    expect(mockRouter.replace).toHaveBeenCalledWith('/ayuda')
  })
})
