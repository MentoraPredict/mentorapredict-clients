import type { ApiClient } from '@/api/client'
import type { components } from '@/api/contract/classroom'

export type Aula = components['schemas']['AulaResponse']
export type CrearAulaRequest = components['schemas']['CrearAulaRequest']
export type MiembroAula = components['schemas']['MiembroAulaResponse']
export type MatricularEstudianteRequest = components['schemas']['MatricularEstudianteRequest']

/** Classrooms visible to the active role; teachers only see their own. */
export function listarAulas(api: ApiClient, anioLectivo?: number) {
  const query = anioLectivo === undefined ? '' : `?anioLectivo=${anioLectivo}`
  return api.send<Aula[]>('GET', `/v1/aulas${query}`)
}

/** Creates the classroom; the key makes a retry return the first one instead of a duplicate. */
export function crearAula(api: ApiClient, request: CrearAulaRequest, idempotencyKey: string) {
  return api.send<Aula>('POST', '/v1/aulas', request, { idempotencyKey })
}

export function obtenerAula(api: ApiClient, aulaId: string) {
  return api.send<Aula>('GET', `/v1/aulas/${encodeURIComponent(aulaId)}`)
}

/** Closing an already closed classroom is safe and returns the same classroom. */
export function cerrarAula(api: ApiClient, aulaId: string) {
  return api.send<Aula>('POST', `/v1/aulas/${encodeURIComponent(aulaId)}/cierre`)
}

export function listarMiembros(api: ApiClient, aulaId: string) {
  return api.send<MiembroAula[]>('GET', `/v1/aulas/${encodeURIComponent(aulaId)}/miembros`)
}

export function matricularEstudiante(
  api: ApiClient,
  aulaId: string,
  request: MatricularEstudianteRequest,
) {
  return api.send<MiembroAula>('POST', `/v1/aulas/${encodeURIComponent(aulaId)}/miembros`, request)
}

export function retirarEstudiante(api: ApiClient, aulaId: string, estudianteId: string) {
  return api.send<MiembroAula>(
    'DELETE',
    `/v1/aulas/${encodeURIComponent(aulaId)}/miembros/${encodeURIComponent(estudianteId)}`,
  )
}
