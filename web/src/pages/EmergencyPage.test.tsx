import type { EmergencyApi } from '@mentorapredict/core/identity/emergency'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { SignInOptions } from '@/auth/signInOptions'
import { createFakeAuthClient } from '@/test/fakeAuthClient'
import { renderApp } from '@/test/renderApp'

function open(api: Partial<EmergencyApi>, enter = vi.fn(() => true)) {
  const signInOptions: SignInOptions = {
    loadMethods: () => Promise.resolve([]),
    password: null,
    emergency: { api: api as EmergencyApi, enter },
  }
  renderApp(createFakeAuthClient(), { signInOptions, path: '/emergency' })
  return enter
}

const type = (label: string, value: string) => userEvent.type(screen.getByLabelText(label), value)
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))

describe('emergency access', () => {
  it('does not send an incomplete form, and enters with a complete one', async () => {
    const signIn = vi.fn<EmergencyApi['signIn']>().mockResolvedValue({ ok: true, data: { accessToken: 'jwt', expiresAt: '2099-01-01T00:00:00Z' } })
    const enter = open({ signIn })

    await screen.findByRole('heading', { name: 'Acceso de emergencia' })
    await press('Ingresar')
    expect(screen.getByText('Escriba los seis dígitos.')).toBeInTheDocument()
    expect(signIn).not.toHaveBeenCalled()

    await type('Usuario', 'rescate')
    await type('Contraseña', 'una-clave-muy-larga')
    await type('Código de seis dígitos', '123456')
    await press('Ingresar')
    expect(signIn).toHaveBeenCalledWith({ username: 'rescate', password: 'una-clave-muy-larga', code: '123456' })
    expect(enter).toHaveBeenCalledWith('jwt', '2099-01-01T00:00:00Z')
  })

  it('does not say why the server rejected', async () => {
    open({ signIn: vi.fn<EmergencyApi['signIn']>().mockResolvedValue({ ok: false, failure: 'rejected' }) })
    await screen.findByLabelText('Usuario')
    await type('Usuario', 'rescate')
    await type('Contraseña', 'una-clave-muy-larga')
    await type('Código de seis dígitos', '000000')
    await press('Ingresar')
    expect(await screen.findByRole('alert')).toHaveTextContent('Revise los datos y el código')
  })

  it('shows the second factor once and activates the account', async () => {
    const begin = vi.fn<EmergencyApi['begin']>().mockResolvedValue({ ok: true, data: { secret: 'JBSWY3DP', provisioningUri: 'otpauth://totp/x' } })
    const confirm = vi.fn<EmergencyApi['confirm']>().mockResolvedValue({ ok: true, data: true })
    open({ begin, confirm })

    await userEvent.click(await screen.findByRole('button', { name: 'Activar la cuenta por primera vez' }))
    await type('Usuario', 'rescate')
    await type('Secreto de instalación', 'instalacion')
    await type('Contraseña', 'una-clave-muy-larga')
    await press('Crear la cuenta')
    expect(await screen.findByText('JBSWY3DP')).toBeInTheDocument()

    await type('Código de seis dígitos', '123456')
    await press('Activar la cuenta')
    expect(confirm).toHaveBeenCalledWith({ username: 'rescate', password: 'una-clave-muy-larga', code: '123456' })
    expect(await screen.findByText('La cuenta de emergencia quedó activa')).toBeInTheDocument()
    expect(screen.queryByText('JBSWY3DP')).not.toBeInTheDocument()
  })
})
