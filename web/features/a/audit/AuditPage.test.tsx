import { listAuditRecords } from '@mentorapredict/core/audit/api'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { auditApi } from '@/test/auditApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1)

describe('the log of the institution', () => {
  it('lists the most recent first, says who did it and that this query was recorded too', async () => {
    await renderSignedIn('/audit', { api: auditApi() })
    await screen.findByRole('table', { name: 'Registros de auditoría' })
    // The first one is the query that the screen just made.
    expect(rows()[0]).toHaveTextContent('Consultar la bitácora')
    expect(await within(rows()[0]!).findByText('María López')).toBeInTheDocument()
    expect(screen.getByText(/Se muestran los 50 más recientes\./)).toBeInTheDocument()
    expect(screen.getByText(/queda registrada como un acceso a la bitácora/)).toBeInTheDocument()
    expect(within(rows()[0]!).getByRole('link')).toHaveAttribute('href', expect.stringMatching(/^\/audit\/records\/[0-9a-f-]{36}$/))
  })

  it('loads the older records with "Cargar más registros" until there are no more', async () => {
    await renderSignedIn('/audit', { api: auditApi() })
    await userEvent.click(await screen.findByRole('button', { name: 'Cargar más registros' }))
    expect(await screen.findByText(/registros que hay\./)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cargar más registros' })).not.toBeInTheDocument()
  })

  it('asks the service for the filters, and can take them off', async () => {
    await renderSignedIn('/audit', { api: auditApi() })
    await screen.findByRole('table', { name: 'Registros de auditoría' })
    // The form is made again with every change of the address, so it is looked up each time.
    const form = () => screen.getByRole('form', { name: 'Filtros de los registros' })
    await userEvent.selectOptions(within(form()).getByLabelText('Tipo'), 'CHANGE')
    await userEvent.click(within(form()).getByRole('button', { name: 'Aplicar los filtros' }))
    // Five changes that the audit derived and five corrections of grades.
    expect(await screen.findByText(/Se muestran los 10 registros que hay\./)).toBeInTheDocument()
    expect(rows()).toHaveLength(10)

    await userEvent.selectOptions(within(form()).getByLabelText('Servicio'), 'grading-service')
    await userEvent.click(within(form()).getByRole('button', { name: 'Aplicar los filtros' }))
    expect(await screen.findByText(/Se muestran los 5 registros que hay\./)).toBeInTheDocument()

    await userEvent.click(within(form()).getByRole('button', { name: 'Quitar los filtros' }))
    expect(await screen.findByText(/Se muestran los 50 más recientes\./)).toBeInTheDocument()
  })

  it('opens already filtered from an address, such as the one of an alert', async () => {
    await renderSignedIn('/audit?producer=tenant-service', { api: auditApi() })
    expect(await screen.findByText(/Se muestran los 3 registros que hay\./)).toBeInTheDocument()
    expect(screen.getByLabelText('Servicio')).toHaveValue('tenant-service')
  })

  it('does not accept a last day before the first one', async () => {
    await renderSignedIn('/audit', { api: auditApi() })
    await screen.findByRole('table', { name: 'Registros de auditoría' })
    const form = screen.getByRole('form', { name: 'Filtros de los registros' })
    fireEvent.change(within(form).getByLabelText('Desde el día'), { target: { value: '2026-12-10' } })
    fireEvent.change(within(form).getByLabelText('Hasta el día'), { target: { value: '2026-12-01' } })
    expect(within(form).getByText('Debe ser igual o posterior al primer día.')).toBeInTheDocument()
    expect(within(form).getByRole('button', { name: 'Aplicar los filtros' })).toBeDisabled()
  })

  it('shows the failure of the service, with a way to try again', async () => {
    const failing = { send: () => Promise.resolve({ ok: false as const, failure: 'unavailable' as const, body: null }) }
    await renderSignedIn('/audit', { api: failing })
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })
})

describe('one record of the log', () => {
  it('shows what changed, and the chain of hashes in another tab', async () => {
    await renderSignedIn('/audit/records/40000000-0000-4000-8000-000000000001', { api: auditApi() })
    expect(await screen.findByRole('heading', { name: 'Registro 1' })).toBeInTheDocument()
    expect(screen.getByText('Activar un módulo')).toBeInTheDocument()
    const changes = screen.getByRole('table', { name: 'Cambios del registro' })
    expect(within(changes).getByText('Módulo MOD-05')).toBeInTheDocument()
    expect(within(changes).getByText('Activo')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('tab', { name: 'Cadena de huellas' }))
    expect(screen.getByText('0'.repeat(64))).toBeInTheDocument()
  })

  it('shows only the fingerprint of a personal data, never its value', async () => {
    const api = auditApi()
    const found = await listAuditRecords(api, { producer: 'grading-service', kind: 'CHANGE' })
    const id = found.ok ? found.data.items[0]!.id : ''
    await renderSignedIn(`/audit/records/${id}`, { api })
    expect(await screen.findByText('Corregir una calificación')).toBeInTheDocument()
    const changes = screen.getByRole('table', { name: 'Cambios del registro' })
    expect(within(changes).getByText('Nota')).toBeInTheDocument()
    expect(within(changes).getAllByText(/^Huella/)).toHaveLength(2)
  })

  it('says when there is no record with that identifier', async () => {
    await renderSignedIn('/audit/records/00000000-0000-4000-8000-000000000000', { api: auditApi() })
    expect(await screen.findByText('No hay un registro con ese identificador')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a los registros' })).toHaveAttribute('href', '/audit')
  })
})

describe('integrity of the log', () => {
  it('lists the signed checkpoints and says that the chain is intact', async () => {
    await renderSignedIn('/audit/integrity', { api: auditApi() })
    const table = await screen.findByRole('table', { name: 'Puntos de control firmados' })
    expect(within(table).getAllByRole('row').slice(1)).toHaveLength(3)
    expect(within(table).getByText('Registros del 1 al 20')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Verificar la cadena' }))
    expect(await screen.findByText('La cadena está intacta')).toBeInTheDocument()
    expect(screen.getByText(/con 3 puntos de control comprobados/)).toBeInTheDocument()
  })

  it('finds the record that someone changed', async () => {
    await renderSignedIn('/audit/integrity', { api: auditApi({ tamperedAt: 37 }) })
    await userEvent.click(await screen.findByRole('button', { name: 'Verificar la cadena' }))
    expect(await screen.findByText('La cadena no coincide')).toBeInTheDocument()
    expect(screen.getByText(/La cadena se rompe en el registro 37\./)).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('alguien lo cambió')
  })

  it('can start from a record, and refuses a number that is not one', async () => {
    await renderSignedIn('/audit/integrity', { api: auditApi({ tamperedAt: 37 }) })
    const from = await screen.findByLabelText('Desde el registro')
    await userEvent.type(from, '38')
    await userEvent.click(screen.getByRole('button', { name: 'Verificar la cadena' }))
    expect(await screen.findByText(/intacta del registro 38/)).toBeInTheDocument()

    await userEvent.clear(from)
    await userEvent.type(from, '0')
    expect(screen.getByText('Escriba un número entero desde 1.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Verificar la cadena' })).toBeDisabled()
    expect(from).toHaveValue(0)
  })
})

describe('alerts of the audit', () => {
  it('lists what the audit detected, each one in words', async () => {
    await renderSignedIn('/audit/alerts', { api: auditApi() })
    const table = await screen.findByRole('table', { name: 'Alertas de auditoría' })
    expect(within(table).getAllByRole('row').slice(1)).toHaveLength(3)
    expect(within(table).getByText('Vio 14 registros en 40 minutos; lo habitual es hasta 10.')).toBeInTheDocument()
    expect(within(table).getByText(/le faltan los números 7, 8/)).toBeInTheDocument()
    expect(within(table).getByText(/desde hace 190 minutos/)).toBeInTheDocument()
    // The person of the alert leads to their records.
    const person = await within(table).findByRole('link', { name: 'Lucía Paredes' })
    expect(person).toHaveAttribute('href', expect.stringContaining('/audit?actorId=10000000-0000-4000-8000-000000000003'))
  })

  it('filters by type, and shows the failure of the integrity when there is one', async () => {
    await renderSignedIn('/audit/alerts', { api: auditApi({ tamperedAt: 37 }) })
    await waitFor(() => expect(within(screen.getByRole('table')).getAllByRole('row').slice(1)).toHaveLength(4))
    await userEvent.selectOptions(screen.getByLabelText('Tipo de alerta'), 'INTEGRITY_FAILURE')
    await waitFor(() => expect(within(screen.getByRole('table')).getAllByRole('row').slice(1)).toHaveLength(1))
    expect(screen.getByText('La verificación periódica falló desde el registro 37.')).toBeInTheDocument()
  })
})
