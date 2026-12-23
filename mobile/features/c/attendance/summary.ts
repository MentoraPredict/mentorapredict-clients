import type { EstadoAsistencia } from '@mentorapredict/core/classroom/api'

export interface AttendanceCounts {
  total: number
  presentes: number
  atrasos: number
  faltasJustificadas: number
  faltasInjustificadas: number
  permisos: number
}

export function countStates(states: Iterable<EstadoAsistencia>): AttendanceCounts {
  const counts: AttendanceCounts = {
    total: 0,
    presentes: 0,
    atrasos: 0,
    faltasJustificadas: 0,
    faltasInjustificadas: 0,
    permisos: 0,
  }
  for (const state of states) {
    counts.total += 1
    if (state === 'PRESENTE') counts.presentes += 1
    if (state === 'ATRASO') counts.atrasos += 1
    if (state === 'FALTA_JUSTIFICADA') counts.faltasJustificadas += 1
    if (state === 'FALTA_INJUSTIFICADA') counts.faltasInjustificadas += 1
    if (state === 'PERMISO') counts.permisos += 1
  }
  return counts
}
