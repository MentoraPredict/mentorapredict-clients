import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

describe('change password', () => {
  it('changes the password and clears the fields', async () => {
    const fake = createFakeApi({ 'POST /v1/password-changes': { status: 204 } })
    await renderSignedIn('/perfil/contrasena', { api: fake.api })
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Contraseña actual'), 'temporal')
    await user.type(screen.getByLabelText('Contraseña nueva'), 'password-new')
    await user.type(screen.getByLabelText('Confirme la contraseña nueva'), 'password-new')
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))
    expect(await screen.findByText('Contraseña actualizada')).toBeInTheDocument()
    expect(fake.sent('POST /v1/password-changes')).toEqual([{ currentPassword: 'temporal', newPassword: 'password-new' }])
    await waitFor(() => expect(screen.getByLabelText('Contraseña actual')).toHaveValue(''))
  })

  it('refuses mismatched confirmation without calling the server', async () => {
    const fake = createFakeApi()
    await renderSignedIn('/perfil/contrasena', { api: fake.api })
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Contraseña actual'), 'temporal')
    await user.type(screen.getByLabelText('Contraseña nueva'), 'password-new')
    await user.type(screen.getByLabelText('Confirme la contraseña nueva'), 'different')
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Revise los datos')
    expect(fake.fetcher).not.toHaveBeenCalled()
  })
})
