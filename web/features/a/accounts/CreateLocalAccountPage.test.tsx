import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

describe('local account creation', () => {
  it('shows the one-time credentials returned by the service', async () => {
    const fake = createFakeApi({ 'POST /v1/local-accounts': { status: 201, body: { userId: 'user', username: 'mlopez', temporaryPassword: 'temporary' } } })
    await renderSignedIn('/usuarios/crear-cuenta-local', { api: fake.api })
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Identificador de la persona'), '11111111-2222-4333-8444-555555555555')
    await user.type(screen.getByLabelText('Primer nombre'), 'Maria')
    await user.type(screen.getByLabelText('Primer apellido'), 'Lopez')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta local' }))
    expect(await screen.findByText('Cuenta creada')).toBeInTheDocument()
    expect(screen.getByText('temporary')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Crear otra cuenta' }))
    expect(screen.queryByText('temporary')).not.toBeInTheDocument()
  })
})
