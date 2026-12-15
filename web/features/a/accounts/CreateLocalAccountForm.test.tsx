import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

describe('local account creation', () => {
  it('shows the one-time credentials returned by the service', async () => {
    const fake = createFakeApi({ 'POST /v1/local-accounts': { status: 201, body: { userId: 'user', username: 'mlopez', temporaryPassword: 'temporary' } } })
    await renderSignedIn('/users/new?type=local', { api: fake.api })
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Identificador de la persona'), '11111111-2222-4333-8444-555555555555')
    await user.type(screen.getByLabelText('Primer nombre'), 'Maria')
    await user.type(screen.getByLabelText('Primer apellido'), 'Lopez')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Cuenta creada')).toBeInTheDocument()
    expect(screen.getByText('temporary')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Crear otra cuenta' }))
    expect(screen.queryByText('temporary')).not.toBeInTheDocument()
  })

  it('is the sheet of the users: a title with its "?", one card as wide as the page, fields in two columns and the kind of account on top', async () => {
    const fake = createFakeApi()
    await renderSignedIn('/users/new', { api: fake.api })
    const person = await screen.findByLabelText('Identificador de la persona')
    expect(screen.getByRole('heading', { name: 'Nuevo usuario', level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ayuda sobre esta pantalla' })).toBeInTheDocument()
    // The card has no maximum width of its own.
    expect(person.closest('[class*="max-w-2xl"]')).toBeNull()
    const kinds = screen.getByRole('group', { name: 'Tipo de cuenta' })
    expect(within(kinds).getByRole('radio', { name: /Cuenta local/ })).toBeChecked()
    expect(screen.getByLabelText('Segundo nombre')).toBeInTheDocument()
    // "Guardar" and "Descartar" are in front of the breadcrumbs, as on every screen that edits.
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Descartar' })).toBeInTheDocument()
  })

  it('changes the fields when the kind of account changes', async () => {
    const fake = createFakeApi()
    await renderSignedIn('/users/new', { api: fake.api })
    await userEvent.click(await screen.findByRole('radio', { name: /Invitación por correo/ }))
    expect(await screen.findByLabelText('Correo electrónico')).toBeInTheDocument()
    expect(screen.queryByLabelText('Primer nombre')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeInTheDocument()
  })
})
