import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderSignedIn } from '@/test/renderSignedIn'
import { tenantApi } from '@/test/tenantApi'

const strip = () => screen.getByRole('navigation', { name: 'Ruta de navegación' }).parentElement!
/** Turning a module on or off is an action of the menu "Acciones", as in the page of a user. */
const openActions = () => userEvent.click(within(strip()).getByRole('button', { name: 'Acciones' }))

describe('the modules of the institution, as cards', () => {
  it('shows only the modules of the plan, as simple cards that lead to their own page', async () => {
    await renderSignedIn('/modules', { api: tenantApi() })
    const communication = (await screen.findByRole('heading', { name: 'Comunicación' })).closest('li')!
    expect(within(communication).getByText('Activo')).toBeInTheDocument()
    expect(within(communication).getByRole('link', { name: 'Comunicación' })).toHaveAttribute('href', '/modules/MOD-05')
    // The card is only the name, the state and a line: the details and the actions are in its page.
    expect(within(communication).queryByRole('button')).not.toBeInTheDocument()
    expect(within(communication).queryByText('Pantallas en desarrollo')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Alerta temprana' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^(Activar|Desactivar)/ })).not.toBeInTheDocument()
  })

  it('has the search and the "?" in front of the breadcrumbs, as the lists', async () => {
    await renderSignedIn('/modules', { api: tenantApi() })
    await screen.findByRole('heading', { name: 'Comunicación' })
    expect(within(strip()).getByRole('combobox', { name: 'Buscar' })).toBeInTheDocument()
    expect(within(strip()).getByRole('button', { name: 'Ayuda sobre esta pantalla' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Mis módulos', level: 1 })).toHaveClass('sr-only')
  })

  it('searches by name, by description or by code, and says when nothing matches', async () => {
    await renderSignedIn('/modules', { api: tenantApi() })
    await screen.findByRole('heading', { name: 'Comunicación' })
    const search = within(strip()).getByRole('combobox', { name: 'Buscar' })

    await userEvent.type(search, 'comunic{Enter}')
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['Comunicación'])

    // A second text in the same field would be an alternative, so the first one is taken out.
    await userEvent.click(screen.getByRole('button', { name: /^Quitar/ }))
    await userEvent.type(search, 'zzz{Enter}')
    expect(screen.getByText('Nada coincide con la búsqueda.')).toBeInTheDocument()
  })
})

describe('the page of one module', () => {
  it('opens from the card and shows its general information in the base sheet', async () => {
    await renderSignedIn('/modules', { api: tenantApi() })
    await userEvent.click(await screen.findByRole('link', { name: 'Comunicación' }))

    expect(await screen.findByRole('heading', { name: 'Comunicación', level: 1 })).toBeInTheDocument()
    // "Descripción" says what the module does.
    expect(screen.getByText('Descripción')).toBeInTheDocument()
    expect(screen.getByText('Comunicados, mensajes y notificaciones.')).toBeInTheDocument()
    expect(screen.getByText('MOD-05')).toBeInTheDocument()
    expect(screen.getAllByText('Activo').length).toBeGreaterThan(0)
    expect(screen.getByText('Incluido en su plan')).toBeInTheDocument()
    expect(screen.getByText('En desarrollo')).toBeInTheDocument()
    const crumbs = screen.getByRole('navigation', { name: 'Ruta de navegación' })
    expect(within(crumbs).getByRole('link', { name: 'Módulos' })).toHaveAttribute('href', '/modules')
    expect(within(crumbs).getByText('Comunicación').closest('[aria-current="page"]')).not.toBeNull()
  })

  it('turns the module off from the actions and says so', async () => {
    await renderSignedIn('/modules/MOD-05', { api: tenantApi() })
    await screen.findByRole('heading', { name: 'Comunicación', level: 1 })
    await openActions()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Desactivar' }))
    expect(await screen.findByText('Comunicación: desactivado')).toBeInTheDocument()
    expect(screen.getAllByText('Desactivado').length).toBeGreaterThan(0)
    await openActions()
    expect(screen.getByRole('menuitem', { name: 'Activar' })).not.toHaveAttribute('aria-disabled')
  })

  it('has a history that says who turned it on or off and when, and writes the change that was just made', async () => {
    await renderSignedIn('/modules/MOD-05', { api: tenantApi() })
    await screen.findByRole('heading', { name: 'Comunicación', level: 1 })
    expect(await screen.findByText('Cambió el módulo')).toBeInTheDocument()
    expect(screen.getByText('María López')).toBeInTheDocument()
    await openActions()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Desactivar' }))
    // The history is read again after the change, so the second entry arrives a moment later.
    await waitFor(() => expect(screen.getAllByText('Cambió el módulo')).toHaveLength(2))
  })

  it('shows why the server did not turn it on', async () => {
    await renderSignedIn('/modules/MOD-09', { api: tenantApi() })
    await screen.findByRole('heading', { name: 'Pensiones y finanzas', level: 1 })
    await openActions()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Activar' }))
    // The institution of the example is fiscal, so it cannot charge.
    expect(await screen.findByText('No se aplicó el cambio')).toBeInTheDocument()
    expect(screen.getByText(/solo se permiten en instituciones particulares/)).toBeInTheDocument()
  })

  it('does not let a mandatory module be turned off, and says why', async () => {
    await renderSignedIn('/modules/MOD-01', { api: tenantApi() })
    await screen.findByRole('heading', { name: 'Núcleo institucional', level: 1 })
    expect(screen.getByText('Obligatorio')).toBeInTheDocument()
    await openActions()
    expect(screen.getByRole('menuitem', { name: /^Desactivar/ })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText('Es obligatorio: no se puede desactivar.')).toBeInTheDocument()
  })

  it('says that a module outside the plan cannot be turned on, and what it needs and who needs it', async () => {
    await renderSignedIn('/modules/MOD-07', { api: tenantApi() })
    await screen.findByRole('heading', { name: 'Alerta temprana', level: 1 })
    expect(screen.getByText('Fuera del plan')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Asistencia' })).toHaveAttribute('href', '/modules/MOD-04')
    await openActions()
    expect(screen.getByRole('menuitem', { name: /^Activar/ })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText('No está en su plan. Solicítelo al proveedor de MentoraPredict.')).toBeInTheDocument()
  })

  it('lists the modules that need it', async () => {
    await renderSignedIn('/modules/MOD-04', { api: tenantApi() })
    await screen.findByRole('heading', { name: 'Asistencia', level: 1 })
    expect(screen.getByRole('link', { name: 'Alerta temprana' })).toHaveAttribute('href', '/modules/MOD-07')
  })

  it('says when the module does not exist', async () => {
    await renderSignedIn('/modules/MOD-99', { api: tenantApi() })
    expect(await screen.findByText('Módulo no encontrado')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a mis módulos' })).toHaveAttribute('href', '/modules')
  })
})

describe('the catalogue of modules', () => {
  it('offers the modules outside the plan, as cards with a search bar, without installing them', async () => {
    await renderSignedIn('/modules/catalog', { api: tenantApi() })
    expect(await screen.findByRole('heading', { name: 'Alerta temprana' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Convivencia y conducta' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Comunicación' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Alerta temprana' })).toHaveAttribute('href', '/modules/MOD-07')
    expect(within(strip()).getByRole('combobox', { name: 'Buscar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Activar|Instalar/ })).not.toBeInTheDocument()
  })
})

describe('modules and a teacher', () => {
  it('is not available', async () => {
    await renderSignedIn('/modules', { roles: ['DOC'], api: tenantApi() })
    expect(screen.queryByRole('heading', { name: 'Mis módulos' })).not.toBeInTheDocument()
  })
})
