import { createTenantDemo } from '@mentorapredict/core/tenant/demo'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createApiClient } from '@/api/client'
import { renderSignedIn } from '@/test/renderSignedIn'

function tenantApi() {
  const handle = createTenantDemo()
  return createApiClient('/api', () => Promise.resolve('fake-token'), (input, init) => {
    const answer = handle(init?.method ?? 'GET', String(input).replace(/^\/api/, ''), init?.body ? JSON.parse(String(init.body)) : undefined)
    return Promise.resolve(new Response(answer ? JSON.stringify(answer.body) : null, { status: answer?.status ?? 503 }))
  })
}

describe('modules of the institution', () => {
  it('turns a contracted module on and shows its section in the menu', async () => {
    await renderSignedIn('/configuracion', { api: tenantApi() })
    await userEvent.click(await screen.findByRole('button', { name: 'Activar Pensiones y finanzas' }))
    // The institution of the example is fiscal, so it cannot charge.
    expect(await screen.findByText('No se aplicó el cambio')).toBeInTheDocument()
    expect(screen.getByText(/solo se permiten en instituciones particulares/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Desactivar Comunicación' }))
    expect(await screen.findByText('Comunicación: desactivado')).toBeInTheDocument()
  })

  it('shows only the modules of the plan, and says which ones have no screens yet', async () => {
    await renderSignedIn('/configuracion', { api: tenantApi() })
    const communication = (await screen.findByRole('heading', { name: 'Comunicación' })).closest('li')!
    expect(within(communication).getByText('Pantallas en desarrollo')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Alerta temprana' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Desactivar Asistencia' })).not.toBeInTheDocument()
  })

  it('offers in the catalogue the modules outside the plan, without installing them', async () => {
    await renderSignedIn('/configuracion/catalogo', { api: tenantApi() })
    expect(await screen.findByRole('heading', { name: 'Alerta temprana' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Convivencia y conducta' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Comunicación' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Activar|Instalar/ })).not.toBeInTheDocument()
  })

  it('is not available to a teacher', async () => {
    await renderSignedIn('/configuracion', { roles: ['DOC'], api: tenantApi() })
    expect(screen.queryByRole('heading', { name: 'Módulos' })).not.toBeInTheDocument()
  })
})

describe('data of the institution', () => {
  it('saves the AMIE in capital letters and then does not let it be removed', async () => {
    await renderSignedIn('/configuracion/institucion', { api: tenantApi() })
    const amie = await screen.findByLabelText('Código AMIE')
    await userEvent.type(amie, '17h00001')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByText('Datos guardados')).toBeInTheDocument()
    expect(amie).toHaveValue('17H00001')
    await userEvent.clear(amie)
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(screen.getByText('El código ya registrado no se puede borrar.')).toBeInTheDocument()
  })

  it('says when the service does not answer', async () => {
    await renderSignedIn('/configuracion/institucion')
    expect(await screen.findByText('Servicio no disponible')).toBeInTheDocument()
  })
})
