import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'
import type { Aula, MiembroAula } from '../classrooms/api'
import type {
  PaseDeListaDetalleResponse,
  PaseRegistradoResponse,
  RegistroAsistenciaResponse,
} from './api'
import { todayInputValue } from './format'

const AULA: Aula = {
  id: '11111111-1111-4111-8111-111111111111',
  anioLectivo: 2026,
  paraleloId: '22222222-2222-4222-8222-222222222222',
  asignaturaId: '33333333-3333-4333-8333-333333333333',
  docenteId: '44444444-4444-4444-8444-444444444444',
  nombre: 'Matemáticas 2A',
  codigo: 'MAT-2A',
  estado: 'ACTIVA',
  creadaEn: '2026-04-01T12:00:00Z',
  actualizadaEn: '2026-04-01T12:00:00Z',
}

const ANA: MiembroAula = {
  aulaId: AULA.id,
  usuarioId: '77777777-7777-4777-8777-777777777777',
  rol: 'ESTUDIANTE',
  estado: 'ACTIVO',
  nombreVisible: 'Ana Pérez',
  unidoEn: '2026-04-02T12:00:00Z',
  retiradoEn: null,
}

const LUIS: MiembroAula = {
  ...ANA,
  usuarioId: '88888888-8888-4888-8888-888888888888',
  nombreVisible: 'Luis Andrade',
}

const SESSION_ID = '99999999-9999-4999-8999-999999999999'

const RECORD: RegistroAsistenciaResponse = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  sesionId: SESSION_ID,
  estudianteId: ANA.usuarioId,
  estado: 'ATRASO',
  registradaEn: '2026-04-10T13:05:00Z',
  version: 0,
}

const SESSION: PaseDeListaDetalleResponse = {
  id: SESSION_ID,
  aulaId: AULA.id,
  fecha: '2026-04-10',
  estado: 'ABIERTA',
  abiertaEn: '2026-04-10T13:00:00Z',
  cerradaEn: null,
  registros: [RECORD],
}

const REGISTERED: PaseRegistradoResponse = {
  id: SESSION_ID,
  aulaId: AULA.id,
  fecha: todayInputValue(),
  estado: 'ABIERTA',
  abiertaEn: '2026-04-10T13:00:00Z',
  cerradaEn: null,
  replayed: false,
  resultados: [
    { estudianteId: ANA.usuarioId, registroId: RECORD.id, estado: 'CREATED' },
    { estudianteId: LUIS.usuarioId, registroId: RECORD.id, estado: 'CREATED' },
  ],
}

const CLASSROOMS_ROUTE = 'GET /v1/aulas'
const MEMBERS_ROUTE = `GET /v1/aulas/${AULA.id}/miembros`
const ROLL_CALL_ROUTE = 'POST /v1/pases-de-lista'

function recordsRoute(desde = todayInputValue(), hasta = desde) {
  return `GET /v1/paralelos/${AULA.id}/asistencias?desde=${desde}&hasta=${hasta}&pageSize=200`
}

function sessionRoute(id = SESSION_ID) {
  return `GET /v1/pases-de-lista/${id}`
}

function recordsPage(records: RegistroAsistenciaResponse[] = []) {
  return { status: 200, body: { registros: records, siguientePagina: '' } }
}

const students = (count: number): MiembroAula[] =>
  Array.from({ length: count }, (_, index) => ({
    ...ANA,
    usuarioId: `77777777-7777-4777-8777-${String(index + 1).padStart(12, '0')}`,
    nombreVisible: `Estudiante ${index + 1}`,
  }))

async function openTeacher(
  routes: Parameters<typeof createFakeApi>[0] = {},
  members: MiembroAula[] = [ANA, LUIS],
  waitForRoster = true,
) {
  const fake = createFakeApi({
    [CLASSROOMS_ROUTE]: { status: 200, body: [AULA] },
    [MEMBERS_ROUTE]: { status: 200, body: members },
    [recordsRoute()]: recordsPage(),
    ...routes,
  })
  await renderSignedIn('/asistencia', { roles: ['DOC'], api: fake.api })
  await screen.findByRole('heading', { name: 'Asistencia' }, { timeout: 15_000 })
  await userEvent.selectOptions(
    await screen.findByLabelText('Aula', {}, { timeout: 15_000 }),
    AULA.id,
  )
  if (waitForRoster) await screen.findByRole('group', { name: 'Ana Pérez' })
  return fake
}

describe('teacher attendance', () => {
  it('loads the roster and marks every student present without sending anything', async () => {
    const fake = await openTeacher()

    expect(screen.getByRole('group', { name: 'Ana Pérez' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Luis Andrade' })).toBeInTheDocument()
    expect(screen.getAllByRole('radio', { name: 'Presente' })).toHaveLength(2)
    expect(screen.getAllByRole('radio', { name: 'Presente' })[0]).toBeChecked()
    expect(screen.getByText('2 estudiantes en esta aula.')).toBeInTheDocument()
    expect(fake.sent(ROLL_CALL_ROUTE)).toEqual([])
  })

  it('sends one idempotent roll call with the chosen states', async () => {
    const fake = await openTeacher({ [ROLL_CALL_ROUTE]: { status: 201, body: REGISTERED } })

    await userEvent.click(
      within(screen.getByRole('group', { name: 'Luis Andrade' })).getByRole('radio', {
        name: 'Falta justificada',
      }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Guardar pase de lista' }))

    expect(await screen.findByText('Pase de lista registrado')).toBeInTheDocument()
    expect(screen.getByText('Se registraron 2 estudiantes. La hora la asignó el servidor.')).toBeInTheDocument()

    const sent = fake.sent(ROLL_CALL_ROUTE)
    expect(sent).toHaveLength(1)
    const body = sent[0] as {
      aulaId: string
      fecha: string
      items: { registroClienteId: string; estudianteId: string; estado: string }[]
    }
    expect(body.aulaId).toBe(AULA.id)
    expect(body.fecha).toBe(todayInputValue())
    expect(
      body.items.map((item) => ({
        estudianteId: item.estudianteId,
        estado: item.estado,
      })),
    ).toEqual([
      { estudianteId: ANA.usuarioId, estado: 'PRESENTE' },
      { estudianteId: LUIS.usuarioId, estado: 'FALTA_JUSTIFICADA' },
    ])
    for (const item of body.items) {
      expect(item.registroClienteId).toMatch(/^[0-9a-f-]{36}$/)
      expect(item).not.toHaveProperty('dispositivoRegistradoEn')
      expect(item).not.toHaveProperty('dispositivoOffsetMinutos')
    }

    const post = fake.fetcher.mock.calls.find(([, init]) => init?.method === 'POST')!
    const headers = post[1]?.headers as Record<string, string>
    expect(headers['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('reuses the same key when the roll call is retried after a lost answer', async () => {
    const fake = await openTeacher({
      [ROLL_CALL_ROUTE]: ['network-error', { status: 201, body: REGISTERED }],
    })

    await userEvent.click(screen.getByRole('button', { name: 'Guardar pase de lista' }))
    expect(await screen.findByText('No se confirmó el pase de lista')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar pase de lista' }))
    expect(await screen.findByText('Pase de lista registrado')).toBeInTheDocument()

    const posts = fake.fetcher.mock.calls.filter(([, init]) => init?.method === 'POST')
    expect(posts).toHaveLength(2)
    const keys = posts.map(([, init]) => (init?.headers as Record<string, string>)['Idempotency-Key'])
    expect(keys[1]).toBe(keys[0])
    expect(fake.sent(ROLL_CALL_ROUTE)[1]).toEqual(fake.sent(ROLL_CALL_ROUTE)[0])
  })

  it('registers a parallel of forty students without blocking the screen', async () => {
    const fake = await openTeacher(
      { [ROLL_CALL_ROUTE]: { status: 201, body: REGISTERED } },
      students(40),
      false,
    )

    expect(await screen.findByText('40 estudiantes en esta aula.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Marcar todos presentes' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar pase de lista' }))

    expect(await screen.findByText('Pase de lista registrado')).toBeInTheDocument()
    const body = fake.sent(ROLL_CALL_ROUTE)[0] as { items: unknown[] }
    expect(body.items).toHaveLength(40)
  })

  it('keeps a saved session read-only and explains the missing close route', async () => {
    await openTeacher({
      [recordsRoute()]: recordsPage([RECORD]),
      [sessionRoute()]: { status: 200, body: SESSION },
    })

    expect(await screen.findByText('Sesión del 10 de abril de 2026')).toBeInTheDocument()
    expect(screen.getByText('Esta fecha ya tiene un pase de lista')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Guardar pase de lista' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('radio', { name: 'Presente' })[0]).toBeDisabled()
    expect(screen.getByRole('group', { name: 'Ana Pérez' })).toBeInTheDocument()
  })

  it('reports a conflicting student without discarding the roster', async () => {
    const conflict: PaseRegistradoResponse = {
      ...REGISTERED,
      resultados: [
        { estudianteId: ANA.usuarioId, registroId: RECORD.id, estado: 'CREATED' },
        { estudianteId: LUIS.usuarioId, estado: 'CONFLICT' },
      ],
    }
    await openTeacher({ [ROLL_CALL_ROUTE]: { status: 200, body: conflict } })

    await userEvent.click(screen.getByRole('button', { name: 'Guardar pase de lista' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Algunos estudiantes no se actualizaron')
    expect(alert).toHaveTextContent('Luis Andrade')
    expect(screen.getByRole('group', { name: 'Luis Andrade' })).toBeInTheDocument()
  })

  it('offers a retry when the roster cannot be loaded', async () => {
    const fake = await openTeacher(
      {
        [MEMBERS_ROUTE]: [{ status: 503 }, { status: 200, body: [ANA, LUIS] }],
      },
      undefined,
      false,
    )

    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('group', { name: 'Ana Pérez' })).toBeInTheDocument()
    expect(fake.sent(ROLL_CALL_ROUTE)).toEqual([])
  })

  it('explains when the teacher has no active classroom', async () => {
    const fake = createFakeApi({ [CLASSROOMS_ROUTE]: { status: 200, body: [] } })
    await renderSignedIn('/asistencia', { roles: ['DOC'], api: fake.api })

    expect(
      await screen.findByText(
        'No tiene aulas activas para pasar lista. Cuando la institución le asigne un aula, aparecerá aquí.',
        {},
        { timeout: 15_000 },
      ),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Aula')).not.toBeInTheDocument()
  })
})
