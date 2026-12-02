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
  it('shows only the applications of a teacher, without a bar', async () => {
    await renderSignedIn(<HomeScreen />, ['DOC'])
    expect(await screen.findByText('Rol activo: Docente')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Mis aulas. Próximamente' })).toBeOnTheScreen()
    expect(screen.queryByText('Usuarios y roles')).not.toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: 'Aplicaciones' })).not.toBeOnTheScreen()
  })

  it('opens an application', async () => {
    await renderSignedIn(<HomeScreen />)
    await fireEvent.press(await screen.findByRole('button', { name: 'Usuarios y roles' }))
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
  it('has its own bar, with the way back and the help', async () => {
    await renderSignedIn(usersApp())
    // The summary of the application lists the option too: the bar is drawn after it.
    const [, inBar] = await screen.findAllByRole('button', { name: 'Revocar sesiones' })
    await fireEvent.press(inBar!)
    expect(mockRouter.replace).toHaveBeenCalledWith('/usuarios/sesiones')
    await fireEvent.press(screen.getByRole('button', { name: 'Aplicaciones' }))
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/')
    await fireEvent.press(screen.getByRole('button', { name: 'Más' }))
    // Once in the summary and once more in the open sheet.
    expect(screen.getAllByRole('button', { name: 'Acceso de soporte. Vista preliminar' })).toHaveLength(2)
    await fireEvent.press(screen.getByRole('button', { name: 'Ayuda' }))
    expect(mockRouter.replace).toHaveBeenCalledWith('/ayuda')
  })
})
