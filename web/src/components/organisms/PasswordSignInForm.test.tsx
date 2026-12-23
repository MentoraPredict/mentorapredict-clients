import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PasswordSignInForm } from './PasswordSignInForm'

describe('temporary password', () => {
  it('asks for a new password and sends the temporary password only in the next request', async () => {
    const submit = vi.fn().mockResolvedValueOnce('temporary-password').mockResolvedValueOnce('signed-in')
    render(<PasswordSignInForm method={{ id: 'local', kind: 'LOCAL', name: 'Cuenta local' }} focus={false} submit={submit} />)
    fireEvent.change(screen.getByLabelText('Usuario'), { target: { value: 'maria' } })
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'temporal' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    await screen.findByText('Cambie su contraseña temporal')
    fireEvent.change(screen.getByLabelText('Nueva contraseña'), { target: { value: 'nuevasegura' } })
    fireEvent.change(screen.getByLabelText('Confirme la nueva contraseña'), { target: { value: 'nuevasegura' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(2))
    expect(submit).toHaveBeenLastCalledWith({ methodId: 'local', username: 'maria', password: 'temporal', newPassword: 'nuevasegura' })
  })
  it.each([
    ['rejected', 'No pudimos ingresar'],
    ['invalid-password', 'Contraseña no válida'],
    ['rate-limited', 'Demasiados intentos'],
    ['unavailable', 'El servicio no está disponible'],
  ])('shows %s without keeping the password', async (outcome, title) => {
    const submit = vi.fn().mockResolvedValue(outcome)
    render(<PasswordSignInForm method={{ id: 'local', kind: 'LOCAL', name: 'Cuenta local' }} focus={false} submit={submit} />)
    fireEvent.change(screen.getByLabelText('Usuario'), { target: { value: 'maria' } })
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'temporal' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(await screen.findByText(title)).toBeInTheDocument()
    expect(screen.getByLabelText('Contraseña')).toHaveValue('')
  })

  it('does not ask for the password while the request runs', () => {
    const submit = vi.fn().mockReturnValue(new Promise(() => {}))
    render(<PasswordSignInForm method={{ id: 'local', kind: 'LOCAL', name: 'Cuenta local' }} focus={false} submit={submit} />)
    fireEvent.change(screen.getByLabelText('Usuario'), { target: { value: 'maria' } })
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'temporal' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(submit).toHaveBeenCalled()
    expect(screen.queryByText('Escriba su contraseña.')).not.toBeInTheDocument()
  })
})
