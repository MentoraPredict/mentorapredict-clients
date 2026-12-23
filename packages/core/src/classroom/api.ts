import type { ApiClient } from '../api'
import type { Anuncio, Aula, MiembroAula, PaginaAsistencias, PaseDeListaDetalle } from './contract'

export type * from './contract'

/** Only what has a value goes in the address. */
function query(params: Record<string, string | number | undefined>) {
  const parts = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
  return parts.length > 0 ? `?${parts.join('&')}` : ''
}

function attendanceQuery(desde: string, hasta: string, pageSize: number, pageToken?: string) {
  return query({ desde, hasta, pageSize, pageToken })
}

const classroomPath = (aulaId: string) => `/v1/aulas/${encodeURIComponent(aulaId)}`

/** Classrooms visible to the active role; teachers only see their own. */
export const listarAulas = (api: ApiClient, anioLectivo?: number) =>
  api.send<Aula[]>('GET', `/v1/aulas${query({ anioLectivo })}`)

export const obtenerAula = (api: ApiClient, aulaId: string) => api.send<Aula>('GET', classroomPath(aulaId))

export const listarMiembros = (api: ApiClient, aulaId: string) =>
  api.send<MiembroAula[]>('GET', `${classroomPath(aulaId)}/miembros`)

/** Pinned announcements first, then by publication time, as the service returns them. */
export const listarAnuncios = (api: ApiClient, aulaId: string) =>
  api.send<Anuncio[]>('GET', `${classroomPath(aulaId)}/anuncios`)

/** Attendance of a classroom in a date range, with the cursor of the next page. */
export const listarAsistenciasDeAula = (
  api: ApiClient,
  aulaId: string,
  desde: string,
  hasta: string,
  pageToken?: string,
  pageSize = 200,
) =>
  api.send<PaginaAsistencias>(
    'GET',
    `/v1/paralelos/${encodeURIComponent(aulaId)}/asistencias${attendanceQuery(desde, hasta, pageSize, pageToken)}`,
  )

/** The records of one student in a date range; the service decides which ones the role may read. */
export const listarAsistenciasDeEstudiante = (
  api: ApiClient,
  estudianteId: string,
  desde: string,
  hasta: string,
  pageToken?: string,
  pageSize = 50,
) =>
  api.send<PaginaAsistencias>(
    'GET',
    `/v1/asistencias${query({ estudianteId, desde, hasta, pageSize, pageToken })}`,
  )

export const obtenerPaseDeLista = (api: ApiClient, paseId: string) =>
  api.send<PaseDeListaDetalle>('GET', `/v1/pases-de-lista/${encodeURIComponent(paseId)}`)
