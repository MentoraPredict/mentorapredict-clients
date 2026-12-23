import type { DemoReply } from '../tenant/demo'
import type { Anuncio, Aula, EstadoAsistencia, MiembroAula, PaseDeListaDetalle, RegistroAsistencia } from './contract'

const reply = (status: number, body: unknown = null): DemoReply => ({ status, body })

const problem = (status: number, detail: string): DemoReply =>
  reply(status, {
    type: 'about:blank',
    title: status === 400 ? 'Solicitud inválida' : status === 404 ? 'No encontrado' : 'Solicitud rechazada',
    status,
    detail,
  })

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const DAY = 86_400_000

/** The person signed in by the demonstration of the mobile application. */
const DEMO_STUDENT = 'aaaaaaaa-0000-4000-8000-000000000001'
const TEACHER = '10000000-0000-4000-8000-000000000010'

const ACTIVE_CLASSROOM = '11111111-1111-4111-8111-111111111111'
const CLOSED_CLASSROOM = '22222222-2222-4222-8222-222222222222'

const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const addDays = (date: Date, days: number) => {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + days)
  return copy
}

const isIsoDate = (value: string | null): value is string => {
  if (!value || !ISO_DATE.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

const member = (
  aulaId: string,
  usuarioId: string,
  rol: MiembroAula['rol'],
  nombreVisible: string,
  unidoEn: string,
  extra: Pick<MiembroAula, 'estado' | 'retiradoEn'> = { estado: 'ACTIVO' },
): MiembroAula => ({ aulaId, usuarioId, rol, ...extra, nombreVisible, unidoEn })

/** Invented classrooms, attendance and announcements of the AUL facade, kept in memory. */
export function createClassroomDemo(now: Date = new Date()) {
  const currentYear = now.getFullYear()
  const previousYear = currentYear - 1

  const classrooms: Aula[] = [
    {
      id: ACTIVE_CLASSROOM,
      anioLectivo: currentYear,
      paraleloId: '22222222-2222-4222-8222-222222222222',
      asignaturaId: '33333333-3333-4333-8333-333333333333',
      docenteId: TEACHER,
      nombre: 'Matemática 8.º A',
      codigo: 'MAT-8A',
      estado: 'ACTIVA',
      creadaEn: `${currentYear}-04-01T12:00:00Z`,
      actualizadaEn: `${currentYear}-04-15T12:00:00Z`,
    },
    {
      id: CLOSED_CLASSROOM,
      anioLectivo: previousYear,
      paraleloId: '22222222-2222-4222-8222-222222222223',
      asignaturaId: '33333333-3333-4333-8333-333333333334',
      docenteId: TEACHER,
      nombre: 'Ciencias Naturales 9.º B',
      codigo: 'CIE-9B',
      estado: 'ARCHIVADA',
      creadaEn: `${previousYear}-04-01T12:00:00Z`,
      actualizadaEn: `${previousYear}-12-01T12:00:00Z`,
    },
  ]

  const activeMembers: MiembroAula[] = [
    member(ACTIVE_CLASSROOM, TEACHER, 'DOCENTE', 'Rosa Cedeño', `${currentYear}-04-01T12:05:00Z`),
    member(ACTIVE_CLASSROOM, DEMO_STUDENT, 'ESTUDIANTE', 'María López', `${currentYear}-04-02T12:00:00Z`),
    member(ACTIVE_CLASSROOM, '20000000-0000-4000-8000-000000000002', 'ESTUDIANTE', 'Ana Torres', `${currentYear}-04-02T12:05:00Z`),
    member(ACTIVE_CLASSROOM, '20000000-0000-4000-8000-000000000003', 'ESTUDIANTE', 'Luis Paredes', `${currentYear}-04-02T12:10:00Z`),
    member(ACTIVE_CLASSROOM, '20000000-0000-4000-8000-000000000004', 'ESTUDIANTE', 'Sofía Ruiz', `${currentYear}-04-02T12:15:00Z`),
    member(ACTIVE_CLASSROOM, '20000000-0000-4000-8000-000000000005', 'ESTUDIANTE', 'Mateo Vega', `${currentYear}-04-02T12:20:00Z`),
    member(ACTIVE_CLASSROOM, '20000000-0000-4000-8000-000000000006', 'ESTUDIANTE', 'Camila Mora', `${currentYear}-04-02T12:25:00Z`, {
      estado: 'RETIRADO',
      retiradoEn: `${currentYear}-05-10T12:00:00Z`,
    }),
  ]
  const closedMembers: MiembroAula[] = [
    member(CLOSED_CLASSROOM, TEACHER, 'DOCENTE', 'Rosa Cedeño', `${previousYear}-04-01T12:05:00Z`),
    member(CLOSED_CLASSROOM, '20000000-0000-4000-8000-000000000002', 'ESTUDIANTE', 'Ana Torres', `${previousYear}-04-02T12:00:00Z`),
  ]
  const membersByClassroom = new Map<string, MiembroAula[]>([
    [ACTIVE_CLASSROOM, activeMembers],
    [CLOSED_CLASSROOM, closedMembers],
  ])

  const announcements: Anuncio[] = [
    {
      id: '55555555-5555-4555-8555-555555555551',
      aulaId: ACTIVE_CLASSROOM,
      autorId: TEACHER,
      titulo: 'Bienvenidos al aula',
      contenido: 'Este es el espacio de anuncios de Matemática 8.º A. Revise aquí las indicaciones de cada semana.',
      fijado: true,
      publicadoEn: new Date(now.getTime() - 2 * DAY).toISOString(),
      actualizadoEn: new Date(now.getTime() - 2 * DAY).toISOString(),
    },
    {
      id: '55555555-5555-4555-8555-555555555552',
      aulaId: ACTIVE_CLASSROOM,
      autorId: TEACHER,
      titulo: 'Prueba de la unidad 1',
      contenido: 'La evaluación cubre fracciones y números decimales. Traiga los ejercicios resueltos en clase.',
      fijado: false,
      publicadoEn: new Date(now.getTime() - DAY).toISOString(),
      actualizadoEn: new Date(now.getTime() - DAY).toISOString(),
    },
    {
      id: '55555555-5555-4555-8555-555555555553',
      aulaId: CLOSED_CLASSROOM,
      autorId: TEACHER,
      titulo: 'Cierre del año lectivo',
      contenido: 'El aula quedó cerrada; los anuncios publicados siguen disponibles para consulta.',
      fijado: false,
      publicadoEn: `${previousYear}-12-01T12:00:00Z`,
      actualizadoEn: `${previousYear}-12-01T12:00:00Z`,
    },
  ]

  const activeStudents = activeMembers.filter((item) => item.rol === 'ESTUDIANTE' && item.estado === 'ACTIVO')
  const dayStates: EstadoAsistencia[][] = [
    ['PRESENTE', 'PRESENTE', 'ATRASO', 'PRESENTE', 'FALTA_JUSTIFICADA'],
    ['ATRASO', 'PRESENTE', 'PRESENTE', 'PRESENTE', 'PRESENTE'],
    ['FALTA_JUSTIFICADA', 'PRESENTE', 'PRESENTE', 'ATRASO', 'PRESENTE'],
    ['PRESENTE', 'FALTA_INJUSTIFICADA', 'PRESENTE', 'PRESENTE', 'PERMISO'],
  ]
  let recordNumber = 0
  const sessions: PaseDeListaDetalle[] = [0, -1, -3, -5].map((offset, day) => {
    const fecha = isoDay(addDays(now, offset))
    const registros: RegistroAsistencia[] = activeStudents.map((student, index) => {
      recordNumber += 1
      return {
        id: `77777777-7777-4777-8777-${String(recordNumber).padStart(12, '0')}`,
        sesionId: `99999999-9999-4999-8999-${String(day + 1).padStart(12, '0')}`,
        estudianteId: student.usuarioId,
        estado: dayStates[day]![index]!,
        registradaEn: `${fecha}T13:0${index}:00Z`,
        version: 0,
      }
    })
    return {
      id: `99999999-9999-4999-8999-${String(day + 1).padStart(12, '0')}`,
      aulaId: ACTIVE_CLASSROOM,
      fecha,
      estado: 'CERRADA',
      abiertaEn: `${fecha}T12:55:00Z`,
      cerradaEn: `${fecha}T13:10:00Z`,
      registros,
    }
  })

  function readRange(params: URLSearchParams): { desde: string; hasta: string } | DemoReply {
    const desde = params.get('desde')
    const hasta = params.get('hasta')
    if (!isIsoDate(desde) || !isIsoDate(hasta)) return problem(400, 'Las fechas deben tener el formato AAAA-MM-DD.')
    if (desde > hasta) return problem(400, 'La fecha inicial no puede ser posterior a la final.')
    return { desde, hasta }
  }

  function page<T>(items: T[], params: URLSearchParams, defaultSize: number): DemoReply {
    const sizeText = params.get('pageSize')
    const limit = sizeText === null ? defaultSize : Number(sizeText)
    if (!Number.isInteger(limit) || limit < 1 || limit > 200) return problem(400, 'El tamaño de página va de 1 a 200.')
    const token = params.get('pageToken')
    let from = 0
    if (token !== null) {
      if (!/^\d+$/.test(token)) return problem(400, 'El cursor de página no es válido.')
      from = Number(token)
      if (from > items.length) return problem(400, 'El cursor de página no es válido.')
    }
    const slice = items.slice(from, from + limit)
    const next = from + limit < items.length ? String(from + limit) : ''
    return reply(200, { registros: slice, siguientePagina: next })
  }

  const newestFirst = (records: RegistroAsistencia[]) =>
    [...records].sort((left, right) => right.registradaEn.localeCompare(left.registradaEn))

  const recordsOfRange = (desde: string, hasta: string, aulaId?: string) =>
    newestFirst(
      sessions
        .filter((session) => (aulaId === undefined || session.aulaId === aulaId) && session.fecha >= desde && session.fecha <= hasta)
        .flatMap((session) => session.registros),
    )

  function listClassrooms(params: URLSearchParams): DemoReply {
    const year = params.get('anioLectivo')
    if (year === null) return reply(200, classrooms)
    if (!/^\d{4}$/.test(year)) return problem(400, 'El año lectivo no es válido.')
    return reply(200, classrooms.filter((aula) => aula.anioLectivo === Number(year)))
  }

  function listStudentAttendance(params: URLSearchParams): DemoReply {
    const estudianteId = params.get('estudianteId')
    if (!estudianteId || !UUID.test(estudianteId)) return problem(400, 'El identificador del estudiante no es válido.')
    const range = readRange(params)
    if ('status' in range) return range
    const records = recordsOfRange(range.desde, range.hasta).filter((record) => record.estudianteId === estudianteId)
    return page(records, params, 50)
  }

  function listClassroomAttendance(aulaId: string, params: URLSearchParams): DemoReply {
    if (!classrooms.some((aula) => aula.id === aulaId)) return problem(404, 'Su institución no tiene esta aula o usted no tiene acceso.')
    const range = readRange(params)
    if ('status' in range) return range
    return page(recordsOfRange(range.desde, range.hasta, aulaId), params, 200)
  }

  return (method: string, path: string, body?: unknown): DemoReply | null => {
    void body
    const [pathname = '', search = ''] = path.split('?')
    const aulPath = /^\/(?:v1\/)?(aulas|paralelos|asistencias|pases-de-lista)(?:\/|$)/.test(pathname)
    if (!aulPath) return null
    if (method !== 'GET') return problem(405, 'La demostración de aulas y asistencia es de solo lectura.')

    const params = new URLSearchParams(search)

    if (pathname === '/v1/aulas') return listClassrooms(params)
    if (pathname === '/v1/asistencias') return listStudentAttendance(params)

    const classroomMatch = /^\/v1\/aulas\/([^/]+)(?:\/(miembros|anuncios))?$/.exec(pathname)
    if (classroomMatch) {
      const aulaId = decodeURIComponent(classroomMatch[1]!)
      const resource = classroomMatch[2]
      if (!classrooms.some((aula) => aula.id === aulaId)) return problem(404, 'Su institución no tiene esta aula o usted no tiene acceso.')
      if (!resource) return reply(200, classrooms.find((aula) => aula.id === aulaId)!)
      if (resource === 'miembros') return reply(200, membersByClassroom.get(aulaId) ?? [])
      return reply(200, announcements.filter((anuncio) => anuncio.aulaId === aulaId))
    }

    const attendanceMatch = /^\/v1\/paralelos\/([^/]+)\/asistencias$/.exec(pathname)
    if (attendanceMatch) return listClassroomAttendance(decodeURIComponent(attendanceMatch[1]!), params)

    const sessionMatch = /^\/v1\/pases-de-lista\/([^/]+)$/.exec(pathname)
    if (sessionMatch) {
      const paseId = decodeURIComponent(sessionMatch[1]!)
      const session = sessions.find((item) => item.id === paseId)
      return session ? reply(200, session) : problem(404, 'El pase de lista no existe o usted no tiene acceso.')
    }

    return null
  }
}
