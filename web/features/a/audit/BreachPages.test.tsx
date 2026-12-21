import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { auditApi } from '@/test/auditApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const STUDENT = '20000000-0000-4000-8000-000000000001'

describe('accesses to one datum', () => {
  it('asks for an identifier and then shows the roles, without names', async () => {
    await renderSignedIn('/audit/access-report', { api: auditApi() })
    const form = await screen.findByRole('form', { name: 'Dato que se consulta' })
    await userEvent.click(within(form).getByRole('button', { name: 'Ver los accesos' }))
    expect(within(form).getByText('Escriba un identificador con el formato UUID.')).toBeInTheDocument()

    await userEvent.type(within(form).getByLabelText('Identificador'), STUDENT)
    await userEvent.click(within(screen.getByRole('form', { name: 'Dato que se consulta' })).getByRole('button', { name: 'Ver los accesos' }))
    const table = await screen.findByRole('table', { name: 'Accesos: Estudiante' })
    expect(within(table).getAllByText('Autoridad').length).toBeGreaterThan(0)
    expect(within(table).queryByText('María López')).not.toBeInTheDocument()
  })
})

describe('breaches', () => {
  it('lists them with the time left to notify and opens one with what it reached', async () => {
    await renderSignedIn('/audit/breaches', { api: auditApi() })
    const table = await screen.findByRole('table', { name: 'Brechas registradas' })
    expect(within(table).getByText(/Quedan \d+ h para avisar/)).toBeInTheDocument()
    await userEvent.click(within(table).getByRole('link', { name: /muchas fichas/ }))
    const affected = await screen.findByRole('table', { name: 'Datos alcanzados' })
    expect(within(affected).getAllByRole('row').length).toBeGreaterThan(1)
  })

  it('does not register an incomplete one, and registers a complete one', async () => {
    await renderSignedIn('/audit/breaches/new', { api: auditApi() })
    const form = await screen.findByRole('form', { name: 'Registro de la brecha' })
    await userEvent.click(within(form).getByRole('button', { name: 'Registrar la brecha' }))
    expect(within(form).getAllByText('Complete este campo.')).toHaveLength(4)

    const at = (label: string, value: string) => fireEvent.change(within(form).getByLabelText(label), { target: { value } })
    at('Cuándo lo supo la institución', '2026-01-10T08:00')
    at('Qué pasó', 'Una sesión quedó abierta en un equipo compartido.')
    at('Inicio del periodo', '2026-01-09T08:00')
    at('Fin del periodo', '2026-01-09T07:00')
    expect(within(form).getByText('Debe ser posterior al inicio.')).toBeInTheDocument()
    at('Fin del periodo', '2026-01-09T18:00')
    await userEvent.click(within(form).getByRole('button', { name: 'Registrar la brecha' }))

    expect(await screen.findByRole('table', { name: 'Datos alcanzados' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('El plazo de 24 horas para avisar ya venció.')).toBeInTheDocument())
  })
})
