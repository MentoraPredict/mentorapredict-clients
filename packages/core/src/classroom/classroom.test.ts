import { describe, expect, it } from 'vitest'
import { createApiClient } from '../api'
import {
  listarAnuncios,
  listarAsistenciasDeAula,
  listarAsistenciasDeEstudiante,
  listarAulas,
  listarMiembros,
  obtenerAula,
  obtenerPaseDeLista,
} from './api'
import { createClassroomDemo } from './demo'

const NOW = new Date(2026, 11, 23, 12, 0, 0)
const STUDENT = 'aaaaaaaa-0000-4000-8000-000000000001'
const OTHER_STUDENT = '20000000-0000-4000-8000-000000000099'
const ACTIVE_CLASSROOM = '11111111-1111-4111-8111-111111111111'
const CLOSED_CLASSROOM = '22222222-2222-4222-8222-222222222222'
const UNKNOWN_CLASSROOM = '33333333-3333-4333-8333-333333333399'
const SESSION = '99999999-9999-4999-8999-000000000001'
const UNKNOWN_SESSION = '99999999-9999-4999-8999-000000000099'
const RANGE = { desde: '2026-12-01', hasta: '2026-12-31' }

function demoApi(now = NOW) {
  const handle = createClassroomDemo(now)
  return createApiClient('', async () => 'token', async (input, init) => {
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    const answer = handle(init?.method ?? 'GET', String(input), body)
    if (!answer) return new Response(null, { status: 404 })
    return new Response(JSON.stringify(answer.body), { status: answer.status })
  })
}

describe('AUL classroom consultation', () => {
  it('lists the visible classrooms and filters them by school year', async () => {
    const api = demoApi()
    const all = await listarAulas(api)
    expect(all.ok && all.data.map((aula) => aula.id)).toEqual([ACTIVE_CLASSROOM, CLOSED_CLASSROOM])

    const current = await listarAulas(api, 2026)
    expect(current.ok && current.data.map((aula) => aula.nombre)).toEqual(['Matemática 8.º A'])
    const previous = await listarAulas(api, 2025)
    expect(previous.ok && previous.data.map((aula) => aula.estado)).toEqual(['ARCHIVADA'])

    const badYear = await api.send('GET', '/v1/aulas?anioLectivo=20')
    expect(!badYear.ok && badYear.failure).toBe('invalid')
  })

  it('reads one classroom, its members and its announcements', async () => {
    const api = demoApi()
    const classroom = await obtenerAula(api, ACTIVE_CLASSROOM)
    expect(classroom.ok && classroom.data.codigo).toBe('MAT-8A')

    const members = await listarMiembros(api, ACTIVE_CLASSROOM)
    expect(members.ok && members.data.some((item) => item.usuarioId === STUDENT && item.rol === 'ESTUDIANTE')).toBe(true)
    expect(members.ok && members.data.some((item) => item.estado === 'RETIRADO')).toBe(true)

    const announcements = await listarAnuncios(api, ACTIVE_CLASSROOM)
    expect(announcements.ok && announcements.data.map((item) => item.fijado)).toEqual([true, false])
    const closed = await listarAnuncios(api, CLOSED_CLASSROOM)
    expect(closed.ok && closed.data).toHaveLength(1)
  })

  it('does not find a classroom that does not exist', async () => {
    const api = demoApi()
    for (const answer of [
      await obtenerAula(api, UNKNOWN_CLASSROOM),
      await listarMiembros(api, UNKNOWN_CLASSROOM),
      await listarAnuncios(api, UNKNOWN_CLASSROOM),
      await listarAsistenciasDeAula(api, UNKNOWN_CLASSROOM, RANGE.desde, RANGE.hasta),
    ]) {
      expect(!answer.ok && answer.failure).toBe('not-found')
    }
  })

  it('rejects any write: the demonstration is read-only', async () => {
    const answer = await demoApi().send('POST', '/v1/aulas', { nombre: 'Otra' })
    if (answer.ok) throw new Error('a write is refused')
    expect(answer.failure).toBe('unexpected')
    expect(answer.body).toMatchObject({ status: 405 })
  })
})

describe('AUL attendance consultation', () => {
  it('pages the records of one student in a range', async () => {
    const api = demoApi()
    const first = await listarAsistenciasDeEstudiante(api, STUDENT, RANGE.desde, RANGE.hasta, undefined, 2)
    expect(first.ok && first.data.registros).toHaveLength(2)
    expect(first.ok && first.data.siguientePagina).toBe('2')
    if (!first.ok) throw new Error('the first page is read')

    const second = await listarAsistenciasDeEstudiante(api, STUDENT, RANGE.desde, RANGE.hasta, first.data.siguientePagina, 2)
    expect(second.ok && second.data.registros).toHaveLength(2)
    expect(second.ok && second.data.siguientePagina).toBe('')

    const all = await listarAsistenciasDeEstudiante(api, STUDENT, RANGE.desde, RANGE.hasta)
    expect(all.ok && all.data.registros.map((item) => item.estado).sort()).toEqual(
      ['ATRASO', 'FALTA_JUSTIFICADA', 'PRESENTE', 'PRESENTE'].sort(),
    )
  })

  it('pages the attendance of one classroom and finds a date without records', async () => {
    const api = demoApi()
    const page = await listarAsistenciasDeAula(api, ACTIVE_CLASSROOM, RANGE.desde, RANGE.hasta, undefined, 8)
    expect(page.ok && page.data.registros).toHaveLength(8)
    expect(page.ok && page.data.siguientePagina).toBe('8')

    const next = await listarAsistenciasDeAula(api, ACTIVE_CLASSROOM, RANGE.desde, RANGE.hasta, '8', 8)
    expect(next.ok && next.data.registros).toHaveLength(8)
    const last = await listarAsistenciasDeAula(api, ACTIVE_CLASSROOM, RANGE.desde, RANGE.hasta, next.ok ? next.data.siguientePagina : '', 8)
    expect(last.ok && last.data.registros).toHaveLength(4)
    expect(last.ok && last.data.siguientePagina).toBe('')

    const empty = await listarAsistenciasDeAula(api, ACTIVE_CLASSROOM, '2026-12-01', '2026-12-02')
    expect(empty.ok && empty.data.registros).toEqual([])
  })

  it('reads the detail of a roll call and reports a missing one', async () => {
    const api = demoApi()
    const detail = await obtenerPaseDeLista(api, SESSION)
    expect(detail.ok && detail.data.registros).toHaveLength(5)
    expect(detail.ok && detail.data.aulaId).toBe(ACTIVE_CLASSROOM)
    const missing = await obtenerPaseDeLista(api, UNKNOWN_SESSION)
    expect(!missing.ok && missing.failure).toBe('not-found')
  })

  it('refuses an invalid student, range, cursor or page size', async () => {
    const api = demoApi()
    const checks = [
      await listarAsistenciasDeEstudiante(api, 'not-a-uuid', RANGE.desde, RANGE.hasta),
      await listarAsistenciasDeEstudiante(api, STUDENT, '2026-12-31', '2026-12-01'),
      await listarAsistenciasDeEstudiante(api, STUDENT, '31-12-2026', RANGE.hasta),
      await listarAsistenciasDeEstudiante(api, STUDENT, '2026-02-30', RANGE.hasta),
      await listarAsistenciasDeEstudiante(api, STUDENT, RANGE.desde, RANGE.hasta, 'x', 2),
      await listarAsistenciasDeEstudiante(api, STUDENT, RANGE.desde, RANGE.hasta, '999', 2),
      await listarAsistenciasDeEstudiante(api, STUDENT, RANGE.desde, RANGE.hasta, undefined, 0),
      await listarAsistenciasDeEstudiante(api, STUDENT, RANGE.desde, RANGE.hasta, undefined, 201),
      await listarAsistenciasDeAula(api, ACTIVE_CLASSROOM, '2026-12-31', '2026-12-01'),
    ]
    for (const answer of checks) expect(!answer.ok && answer.failure).toBe('invalid')

    const other = await listarAsistenciasDeEstudiante(api, OTHER_STUDENT, RANGE.desde, RANGE.hasta)
    expect(other.ok && other.data).toEqual({ registros: [], siguientePagina: '' })
  })

  it('leaves routes of other services and unknown resources to the service', async () => {
    const api = demoApi()
    const otherService = await api.send('GET', '/v1/users')
    expect(!otherService.ok && otherService.failure).toBe('not-found')
    const unknown = await api.send('GET', `/v1/aulas/${ACTIVE_CLASSROOM}/desconocido`)
    expect(!unknown.ok && unknown.failure).toBe('not-found')
  })
})
