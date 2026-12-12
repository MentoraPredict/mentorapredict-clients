import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderSignedIn } from '@/test/renderSignedIn'

const trail = () => within(screen.getByRole('navigation', { name: 'Ruta de navegación' }))

describe('breadcrumbs', () => {
  it('are not on the home page', async () => {
    await renderSignedIn('/')
    expect(screen.queryByRole('navigation', { name: 'Ruta de navegación' })).not.toBeInTheDocument()
  })

  it('lead from an option back to its application and to the home page', async () => {
    await renderSignedIn('/usuarios/sesiones')
    expect(trail().getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/')
    expect(trail().getByRole('link', { name: 'Usuarios y roles' })).toHaveAttribute('href', '/usuarios')
    expect(trail().getByText('Revocar sesiones').closest('[aria-current]')).toHaveAttribute('aria-current', 'page')
    await userEvent.click(trail().getByRole('link', { name: 'Inicio' }))
    expect(screen.queryByRole('navigation', { name: 'Ruta de navegación' })).not.toBeInTheDocument()
  })

  it.each([
    ['/notificaciones', 'Notificaciones'],
    ['/perfil/contrasena', 'Cambiar contraseña'],
  ])('name the current page of %s', async (path, name) => {
    await renderSignedIn(path)
    expect(trail().getByText(name)).toBeInTheDocument()
  })
})
