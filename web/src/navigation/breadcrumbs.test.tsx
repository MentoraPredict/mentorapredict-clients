import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderSignedIn } from '@/test/renderSignedIn'

const trail = () => within(screen.getByRole('navigation', { name: 'Ruta de navegación' }))

describe('breadcrumbs', () => {
  it('are not on the home page', async () => {
    await renderSignedIn('/')
    expect(screen.queryByRole('navigation', { name: 'Ruta de navegación' })).not.toBeInTheDocument()
  })

  it.each([
    ['/notifications', 'Notificaciones'],
    ['/profile/password', 'Cambiar contraseña'],
  ])('name the current page of %s', async (path, name) => {
    await renderSignedIn(path)
    expect(trail().getByText(name)).toBeInTheDocument()
  })
})
