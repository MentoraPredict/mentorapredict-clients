import { fireEvent, screen } from '@testing-library/react-native'
import { DEMO_USER } from '@/demo/demoApi'
import { renderSignedIn } from '@/test/renderSignedIn'
import { RevokeSessionsScreen } from './sessions/RevokeSessionsScreen'
import { SupportApprovalScreen } from './support/SupportApprovalScreen'
import { UserRolesScreen } from './user-roles/UserRolesScreen'

jest.mock('expo-router', () => ({ useRouter: () => ({ dismissTo: jest.fn() }) }))

const NOT_FOUND = '00000000-0000-4000-8000-000000000404'
const field = () => screen.findByLabelText('Identificador de la cuenta')
const press = async (name: string) => fireEvent.press(screen.getByRole('button', { name }))

describe('revoke sessions', () => {
  it('does not send an identifier with a wrong format', async () => {
    const fetcher = jest.fn()
    await renderSignedIn(<RevokeSessionsScreen />, ['ADM'], fetcher)
    await fireEvent.changeText(await field(), 'abc')
    await press('Continuar')
    expect(screen.getByText('Escriba un identificador con el formato UUID.')).toBeOnTheScreen()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('asks for a confirmation before it revokes', async () => {
    await renderSignedIn(<RevokeSessionsScreen />)
    await fireEvent.changeText(await field(), DEMO_USER)
    await press('Continuar')
    expect(screen.getByText('Confirme la revocación')).toBeOnTheScreen()
    await press('Revocar todas las sesiones')
    expect(await screen.findByText('Sesiones revocadas')).toBeOnTheScreen()
  })

  it('explains that the user does not exist', async () => {
    await renderSignedIn(<RevokeSessionsScreen />)
    await fireEvent.changeText(await field(), NOT_FOUND)
    await press('Continuar')
    await press('Revocar todas las sesiones')
    expect(await screen.findByText('Usuario no encontrado')).toBeOnTheScreen()
  })
})

describe('roles of a user', () => {
  it('lists the roles without offering to change them', async () => {
    await renderSignedIn(<UserRolesScreen />)
    await fireEvent.changeText(await field(), DEMO_USER)
    await press('Consultar')
    expect(await screen.findByText('Apoyo de secretaría')).toBeOnTheScreen()
    expect(screen.getByText('Docente')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: /Asignar|Retirar/ })).not.toBeOnTheScreen()
  })
})

describe('answers of the server', () => {
  const answering = (status: number) => jest.fn(async () => ({ ok: false, status, json: async () => ({}) }) as Response)
  const consult = async (fetcher: typeof fetch) => {
    await renderSignedIn(<UserRolesScreen />, ['ADM'], fetcher)
    await fireEvent.changeText(await field(), DEMO_USER)
    await press('Consultar')
  }

  it.each([
    [401, 'La sesión no es válida'],
    [403, 'No tiene permiso'],
  ])('shows a %i without leaving the screen', async (status, title) => {
    await consult(answering(status))

    expect(await screen.findByText(title)).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Consultar' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Iniciar sesión de nuevo' }) !== null).toBe(status === 401)
  })

  it('says that the server does not answer, and repeats the request', async () => {
    const fetcher = jest.fn(async (): Promise<Response> => Promise.reject(new TypeError('Network request failed')))
    await consult(fetcher)

    expect(await screen.findByText('El servidor no responde')).toBeOnTheScreen()
    fetcher.mockClear()
    await press('Repetir la solicitud')
    expect(fetcher).toHaveBeenCalled()
  })

  it('shows a refused revocation', async () => {
    await renderSignedIn(<RevokeSessionsScreen />, ['ADM'], answering(403))
    await fireEvent.changeText(await field(), DEMO_USER)
    await press('Continuar')
    await press('Revocar todas las sesiones')

    expect(await screen.findByText('No tiene permiso')).toBeOnTheScreen()
  })
})

describe('support access', () => {
  it('is a preview that sends nothing', async () => {
    await renderSignedIn(<SupportApprovalScreen />)
    expect(await screen.findByRole('button', { name: 'Aprobar acceso' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Rechazar' })).toBeDisabled()
  })
})
