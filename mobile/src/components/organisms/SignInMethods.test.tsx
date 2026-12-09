import type { LoginMethod, PasswordSignIn } from '@mentorapredict/core/identity/signIn'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { SignInMethods } from './SignInMethods'

const keycloak: LoginMethod = { id: '1', kind: 'KEYCLOAK', name: 'Cuentas propias' }
const google: LoginMethod = { id: '2', kind: 'OIDC', name: 'Google' }
const local: LoginMethod = { id: '3', kind: 'LOCAL', name: 'Cuenta local' }
const directory: LoginMethod = { id: '4', kind: 'ACTIVE_DIRECTORY', name: 'Active Directory' }

const button = (name: string) => screen.queryByRole('button', { name })

describe('sign-in methods', () => {
  it('shows only the active methods', async () => {
    await render(<SignInMethods methods={[google, local, directory]} password={null} />)

    expect(button('Continuar con Google')).toBeOnTheScreen()
    expect(button('Continuar con Cuentas propias')).not.toBeOnTheScreen()
    expect(screen.getByRole('radio', { name: 'Cuenta local' })).toBeChecked()
    expect(screen.getByRole('button', { name: 'Ingresar' })).toBeDisabled()
  })

  it('has no form when Keycloak is the only method', async () => {
    await render(<SignInMethods methods={[keycloak]} password={null} />)

    expect(button('Iniciar sesión')).toBeOnTheScreen()
    expect(screen.queryByLabelText('Contraseña')).not.toBeOnTheScreen()
  })

  it('says that a provider cannot be opened yet', async () => {
    await render(<SignInMethods methods={[google]} password={null} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar con Google' }))

    expect(screen.getByText('El ingreso con Google todavía no está disponible')).toBeOnTheScreen()
  })

  it('sends the chosen method, rejects without a cause and forgets the password', async () => {
    const password = jest.fn<ReturnType<PasswordSignIn>, Parameters<PasswordSignIn>>(async () => 'rejected')
    await render(<SignInMethods methods={[local, directory]} password={password} />)

    await fireEvent.press(screen.getByRole('radio', { name: 'Active Directory' }))
    await fireEvent.changeText(screen.getByLabelText('Usuario'), 'docente')
    await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'una clave de prueba')
    await fireEvent.press(screen.getByRole('button', { name: 'Ingresar' }))

    expect(password).toHaveBeenCalledWith({ methodId: '4', username: 'docente', password: 'una clave de prueba' })
    expect(await screen.findByText('No pudimos ingresar')).toBeOnTheScreen()
    expect(screen.getByLabelText('Contraseña').props.value).toBe('')
    expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(true)
  })
  it('replaces a temporary password on first sign-in', async () => {
    const password = jest.fn<ReturnType<PasswordSignIn>, Parameters<PasswordSignIn>>()
      .mockResolvedValueOnce('temporary-password').mockResolvedValueOnce('signed-in')
    await render(<SignInMethods methods={[local]} password={password} />)
    await fireEvent.changeText(screen.getByLabelText('Usuario'), 'maria')
    await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'temporal')
    await fireEvent.press(screen.getByRole('button', { name: 'Ingresar' }))
    expect(await screen.findByText('Cambie su contraseña temporal')).toBeOnTheScreen()
    await fireEvent.changeText(screen.getByLabelText('Nueva contraseña'), 'nuevasegura')
    await fireEvent.changeText(screen.getByLabelText('Confirme la nueva contraseña'), 'nuevasegura')
    await fireEvent.press(screen.getByRole('button', { name: 'Ingresar' }))
    expect(password).toHaveBeenLastCalledWith({ methodId: '3', username: 'maria', password: 'temporal', newPassword: 'nuevasegura' })
  })

  it.each([
    ['invalid-password', 'Contraseña no válida'],
    ['rate-limited', 'Demasiados intentos'],
    ['unavailable', 'El servicio no está disponible'],
  ] as const)('shows %s without keeping the password', async (outcome, title) => {
    const password = jest.fn<ReturnType<PasswordSignIn>, Parameters<PasswordSignIn>>(async () => outcome)
    await render(<SignInMethods methods={[local]} password={password} />)
    await fireEvent.changeText(screen.getByLabelText('Usuario'), 'maria')
    await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'temporal')
    await fireEvent.press(screen.getByRole('button', { name: 'Ingresar' }))
    expect(await screen.findByText(title)).toBeOnTheScreen()
    expect(screen.getByLabelText('Contraseña')).toHaveProp('value', '')
  })

})
