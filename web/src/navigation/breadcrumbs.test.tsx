import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const trail = () => within(screen.getByRole('navigation', { name: 'Ruta de navegación' }))

describe('breadcrumbs', () => {
  it('are not on the home page', async () => {
    await renderSignedIn('/')
    expect(screen.queryByRole('navigation', { name: 'Ruta de navegación' })).not.toBeInTheDocument()
  })

  it('lead from an option back to its application and to the home page', async () => {
    await renderSignedIn('/settings/roles')
    expect(trail().getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/')
    expect(trail().getByRole('link', { name: 'Configuración' })).toHaveAttribute('href', '/settings')
    expect(trail().getByText('Roles').closest('[aria-current]')).toHaveAttribute('aria-current', 'page')
    await userEvent.click(trail().getByRole('link', { name: 'Inicio' }))
    expect(screen.queryByRole('navigation', { name: 'Ruta de navegación' })).not.toBeInTheDocument()
  })

  it('put the option between the application and the thing that is open, as in Configuración > Roles > Docente', async () => {
    await renderSignedIn('/settings/roles/DOC', { api: createFakeApi({ 'GET /v1/roles': { status: 200, body: { roles: [] } } }).api })
    await screen.findByRole('heading', { name: 'Docente', level: 1 })
    const links = trail().getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/settings', '/settings/roles'])
    expect(trail().getByText('Roles')).toBeInTheDocument()
    // The last level is set by the screen once it has the role, a moment after its title.
    expect((await trail().findByText('Docente')).closest('[aria-current]')).toHaveAttribute('aria-current', 'page')
  })

  it('name a new role in the same way', async () => {
    await renderSignedIn('/settings/roles/new')
    expect(await trail().findByText('Nuevo rol')).toBeInTheDocument()
    expect(trail().getByRole('link', { name: 'Roles' })).toHaveAttribute('href', '/settings/roles')
  })

  it.each([
    ['/notifications', 'Notificaciones'],
    ['/profile/password', 'Cambiar contraseña'],
  ])('name the current page of %s', async (path, name) => {
    await renderSignedIn(path)
    expect(trail().getByText(name)).toBeInTheDocument()
  })
})
