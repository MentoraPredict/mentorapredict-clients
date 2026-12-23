import type { EstadoAsistencia, MiembroAula, RegistroAsistencia } from '@mentorapredict/core/classroom/api'

export function activeStudents(members: MiembroAula[]) {
  return members
    .filter((member) => member.rol === 'ESTUDIANTE' && member.estado === 'ACTIVO')
    .sort((left, right) => studentName(left).localeCompare(studentName(right), 'es'))
}

export function studentName(member: MiembroAula) {
  return member.nombreVisible?.trim() || 'Estudiante sin nombre visible'
}

export function savedStates(records: RegistroAsistencia[]) {
  const states: Record<string, EstadoAsistencia> = {}
  for (const record of records) states[record.estudianteId] = record.estado
  return states
}
