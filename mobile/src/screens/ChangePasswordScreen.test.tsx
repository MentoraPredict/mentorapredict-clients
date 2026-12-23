import { fireEvent, render, screen } from '@testing-library/react-native'
import { ChangePasswordScreen } from './ChangePasswordScreen'

const mockSend = jest.fn()
let mockIdp = 'propio'
jest.mock('@/workspace/SessionContext', () => ({
  useSession: () => ({ claims: { idp: mockIdp } }),
  useApi: () => ({ send: mockSend }),
}))

describe('ChangePasswordScreen', () => {
  beforeEach(() => { mockIdp = 'propio'; mockSend.mockReset() })

  it('submits a valid change and clears the passwords', async () => {
    mockSend.mockResolvedValue({ ok: true, status: 204 })
    await render(<ChangePasswordScreen />)
    await fireEvent.changeText(screen.getByLabelText('Contraseña actual'), 'anterior')
    await fireEvent.changeText(screen.getByLabelText('Contraseña nueva'), 'distinta123')
    await fireEvent.changeText(screen.getByLabelText('Confirme la contraseña nueva'), 'distinta123')
    await fireEvent.press(screen.getByRole('button', { name: 'Cambiar contraseña' }))
    expect(await screen.findByText('Contraseña actualizada')).toBeOnTheScreen()
    expect(mockSend).toHaveBeenCalledWith('POST', '/v1/password-changes', { currentPassword: 'anterior', newPassword: 'distinta123' })
    expect(screen.getByLabelText('Contraseña actual')).toHaveProp('value', '')
  })

  it('denies external accounts', async () => {
    mockIdp = 'keycloak'
    await render(<ChangePasswordScreen />)
    expect(screen.getByText('No tiene permiso')).toBeOnTheScreen()
    expect(mockSend).not.toHaveBeenCalled()
  })
})
