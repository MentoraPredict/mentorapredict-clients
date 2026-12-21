import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

async function open() {
  const fake = createFakeApi()
  await renderSignedIn('/settings/permissions', { api: fake.api })
  await screen.findByRole('table', { name: 'Permisos de la plataforma' })
  return fake
}

const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1)

describe('permissions, in one table', () => {
  it('is an option of Configuración, next to Roles', async () => {
    await open()
    expect(screen.getByRole('heading', { level: 1, name: 'Permisos' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Permisos' }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: 'Roles' }).length).toBeGreaterThan(0)
  })

  it('lists every resource with what can be done with it, and says nothing of roles', async () => {
    const { fetcher } = await open()
    const accounts = rows().find((row) => within(row).queryByText('Cuentas'))!
    expect(within(accounts).getByRole('list', { name: 'Permisos sobre Cuentas' })).toHaveTextContent('Consultar')
    expect(within(accounts).getByRole('list', { name: 'Permisos sobre Cuentas' })).toHaveTextContent('Crear')
    expect(within(screen.getByRole('table')).queryByText(/Docente|Administrador de la institución/)).not.toBeInTheDocument()
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('has the search in front of the breadcrumbs and finds a resource', async () => {
    await open()
    const crumbs = screen.getByRole('navigation', { name: 'Ruta de navegación' })
    expect(within(crumbs.parentElement!).getByRole('search')).toBeInTheDocument()
    const before = rows().length
    await userEvent.type(screen.getByRole('combobox', { name: 'Buscar' }), 'cuentas{Enter}')
    expect(rows().length).toBeLessThan(before)
    expect(rows().length).toBeGreaterThan(0)
  })
})
