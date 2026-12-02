/** The catalogue comes from the server as codes. These texts only help to read them. */
const GROUPS: Record<string, string> = {
  idn: 'Identidad y acceso',
  tnt: 'Institución',
  peo: 'Personas',
  grd: 'Calificaciones',
  att: 'Asistencia',
  aud: 'Auditoría',
}

const LABELS: Record<string, string> = {
  'idn.account.create': 'Crear cuentas',
  'idn.role.read': 'Consultar roles',
  'idn.role.manage': 'Administrar roles',
  'idn.access-method.read': 'Consultar métodos de acceso',
  'idn.access-method.manage': 'Administrar métodos de acceso',
  'idn.session.revoke': 'Revocar sesiones',
  'tnt.institution.read': 'Consultar la institución',
  'tnt.institution.manage': 'Administrar la institución',
  'peo.person.read': 'Consultar personas',
  'peo.person.manage': 'Administrar personas',
  'grd.grade.read': 'Consultar calificaciones',
  'grd.grade.record': 'Registrar calificaciones',
  'att.attendance.read': 'Consultar asistencia',
  'att.attendance.record': 'Registrar asistencia',
  'aud.log.read': 'Consultar la auditoría',
}

export const permissionLabel = (code: string) => LABELS[code] ?? code

export function groupPermissions(codes: readonly string[]) {
  const groups = new Map<string, string[]>()
  for (const code of codes) {
    const name = GROUPS[code.split('.')[0] ?? ''] ?? 'Otros'
    groups.set(name, [...(groups.get(name) ?? []), code])
  }
  return [...groups]
}
