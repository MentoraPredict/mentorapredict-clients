import type { ApiClient } from '@/api/client'
import type { components } from '@/api/contract/classroom'

export type EstadoAsistencia = components['schemas']['RegistroAsistenciaResponse']['estado']
export type EstadoPaseDeLista = components['schemas']['PaseDeListaDetalleResponse']['estado']
export type ItemSincronizacionRequest = components['schemas']['ItemSincronizacionRequest']
export type RegistrarPaseDeListaRequest = components['schemas']['RegistrarPaseDeListaRequest']
export type ResultadoSincronizacion = components['schemas']['ResultadoSincronizacion']
export type PaseRegistradoResponse = components['schemas']['PaseRegistradoResponse']
export type PaseDeListaDetalleResponse = components['schemas']['PaseDeListaDetalleResponse']
export type RegistroAsistenciaResponse = components['schemas']['RegistroAsistenciaResponse']
export type PaginaAsistenciasResponse = components['schemas']['PaginaAsistenciasResponse']

function attendanceQuery(desde: string, hasta: string, pageSize: number, pageToken?: string) {
  const query = new URLSearchParams({ desde, hasta, pageSize: String(pageSize) })
  if (pageToken) query.set('pageToken', pageToken)
  return query.toString()
}

export function listarAsistenciasDeAula(
  api: ApiClient,
  aulaId: string,
  desde: string,
  hasta: string,
  pageToken?: string,
  pageSize = 200,
) {
  return api.send<PaginaAsistenciasResponse>(
    'GET',
    `/v1/paralelos/${encodeURIComponent(aulaId)}/asistencias?${attendanceQuery(
      desde,
      hasta,
      pageSize,
      pageToken,
    )}`,
  )
}

export function listarAsistenciasDeEstudiante(
  api: ApiClient,
  estudianteId: string,
  desde: string,
  hasta: string,
  pageToken?: string,
  pageSize = 50,
) {
  const query = new URLSearchParams({
    estudianteId,
    desde,
    hasta,
    pageSize: String(pageSize),
  })
  if (pageToken) query.set('pageToken', pageToken)
  return api.send<PaginaAsistenciasResponse>('GET', `/v1/asistencias?${query.toString()}`)
}

export function registrarPaseDeLista(
  api: ApiClient,
  request: RegistrarPaseDeListaRequest,
  idempotencyKey: string,
) {
  return api.send<PaseRegistradoResponse>('POST', '/v1/pases-de-lista', request, {
    idempotencyKey,
  })
}

export function obtenerPaseDeLista(api: ApiClient, paseId: string) {
  return api.send<PaseDeListaDetalleResponse>(
    'GET',
    `/v1/pases-de-lista/${encodeURIComponent(paseId)}`,
  )
}
