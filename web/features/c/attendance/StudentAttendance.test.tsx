import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'
import type { RegistroAsistenciaResponse } from './api'
import { daysAgoInputValue, todayInputValue } from './format'

const STUDENT_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
const DESDE = daysAgoInputValue(30)
const HASTA = todayInputValue()

const RECORD: RegistroAsistenciaResponse = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  sesionId: '99999999-9999-4999-8999-999999999999',
  estudianteId: STUDENT_ID,
  estado: 'ATRASO',
  registradaEn: '2026-04-10T13:05:00Z',
  version: 0,
}

const LATER: RegistroAsistenciaResponse = {
  ...RECORD,
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  estado: 'PRESENTE',
  registradaEn: '2026-04-11T13:00:00Z',
}

function attendanceRoute(pageToken?: string) {
  const query = new URLSearchParams({
    estudianteId: STUDENT_ID,
    desde: DESDE,
    hasta: HASTA,
    pageSize: '50',
  })
  if (pageToken) query.set('pageToken', pageToken)
  return `GET /v1/asistencias?${query.toString()}`
}

const page = (records: RegistroAsistenciaResponse[], siguientePagina = '') => ({
  status: 200,
  body: { registros: records, siguientePagina },
})

async function openStudent(routes: Parameters<typeof createFakeApi>[0]) {
  const fake = createFakeApi(routes)
  await renderSignedIn('/attendance', {
    roles: ['EST'],
    api: fake.api,
    claims: { sub: STUDENT_ID },
  })
  await screen.findByRole('heading', { name: 'Asistencia' }, { timeout: 15_000 })
  return fake
}

describe('student attendance', () => {
  it('reads only its own records with the subject of the session', async () => {
    await openStudent({ [attendanceRoute()]: page([RECORD]) })

    expect(await screen.findByText(/Registrada el .*8:05/)).toBeInTheDocument()
    expect(screen.getByText('10 de abril de 2026')).toBeInTheDocument()
    expect(screen.getByText('Atraso')).toBeInTheDocument()
    expect(screen.getByText('1 registro en el período consultado.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Identificador del estudiante')).not.toBeInTheDocument()
  })

  it('shows a summary of the loaded states', async () => {
    await openStudent({ [attendanceRoute()]: page([RECORD, LATER]) })

    const summary = await screen.findByLabelText('Resumen de asistencia')
    expect(within(summary).getByText('Atrasos')).toBeInTheDocument()
    expect(within(summary).getByText('Presentes')).toBeInTheDocument()
    expect(summary).toHaveTextContent('Atrasos1')
    expect(summary).toHaveTextContent('Presentes1')
    expect(screen.getByText('2 registros en el período consultado.')).toBeInTheDocument()
  })

  it('loads the next page with a cursor and stops when there is no more', async () => {
    const fake = await openStudent({
      [attendanceRoute()]: page([RECORD], 'cursor-2'),
      [attendanceRoute('cursor-2')]: page([LATER]),
    })

    expect(await screen.findByText(/Registrada el .*8:05/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cargar más' }))

    expect(await screen.findByText('11 de abril de 2026')).toBeInTheDocument()
    expect(screen.getByText('No hay más registros')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cargar más' })).not.toBeInTheDocument()

    const urls = fake.fetcher.mock.calls.map(([input]) => String(input))
    expect(urls.filter((url) => url.includes('pageToken=cursor-2'))).toHaveLength(1)
  })

  it('shows an honest empty state for a period without records', async () => {
    await openStudent({ [attendanceRoute()]: page([]) })

    expect(await screen.findByText('No hay registros de asistencia en este período.')).toBeInTheDocument()
    expect(screen.getByText('Si cree que falta una clase, consulte con su docente.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Resumen de asistencia')).not.toBeInTheDocument()
  })

  it('rejects an inverted period before asking the service', async () => {
    const fake = await openStudent({ [attendanceRoute()]: page([RECORD]) })
    await screen.findByText('Atraso')

    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2000-01-01' } })
    await userEvent.click(screen.getByRole('button', { name: 'Consultar' }))

    expect(
      screen.getByText(
        'Escriba un período válido: la fecha inicial no puede ser posterior a la final.',
      ),
    ).toBeInTheDocument()
    expect(fake.fetcher).toHaveBeenCalledTimes(1)
  })

  it('offers a retry when the records do not load', async () => {
    await openStudent({
      [attendanceRoute()]: [
        { status: 503 },
        page([RECORD]),
      ],
    })

    expect(await screen.findByText('Información no cargada')).toBeInTheDocument()
    expect(screen.getByText('No se pudo cargar su asistencia. Revise su conexión y vuelva a intentar.')).toBeInTheDocument()
    expect(screen.queryByText(/503/)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Atraso')).toBeInTheDocument()
  })

  it('explains a denied read without inventing records', async () => {
    await openStudent({ [attendanceRoute()]: { status: 403 } })

    expect(await screen.findByText('No puede consultar esta asistencia')).toBeInTheDocument()
    expect(screen.queryByText('Sus registros')).not.toBeInTheDocument()
  })
})
