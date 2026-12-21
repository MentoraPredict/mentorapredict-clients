import { SCOPE_LABELS } from '../identity/permissionTexts'
import { permissionLabel } from '../identity/permissionGroups'
import { INSTITUTION_ROLES, isBaseRole } from '../roles'
import { PERIOD_TYPE_NAMES } from '../tenant/periods'
import type { ActorType, AnomalyAlert, AnomalyType, IntegrityVerification, RecordKind, RecordOrigin, RecordResult, VerificationReason } from './contract'

export const KIND_NAMES: Record<RecordKind, string> = { ACCESS: 'Acceso', CHANGE: 'Cambio' }

export const ORIGIN_NAMES: Record<RecordOrigin, string> = {
  REPORTED: 'Lo publicó el servicio',
  DERIVED: 'Lo derivó la auditoría de un evento',
}

export const RESULT_NAMES: Record<RecordResult, string> = { ALLOWED: 'Permitido', DENIED: 'Denegado' }

export const ACTOR_TYPE_NAMES: Record<ActorType, string> = { USER: 'Una persona', SERVICE: 'Un servicio', SYSTEM: 'El sistema' }

/** The services that publish to the audit topic, by their name in the catalogue. */
export const PRODUCER_NAMES: Record<string, string> = {
  'identity-service': 'Identidad',
  'tenant-service': 'Institución',
  'people-service': 'Personas',
  'grading-service': 'Calificaciones',
  'attendance-service': 'Asistencia',
  'audit-service': 'Auditoría',
}

export const RESOURCE_NAMES: Record<string, string> = {
  STUDENT: 'Estudiante',
  GRADE: 'Calificación',
  ATTENDANCE: 'Asistencia',
  AUDIT_LOG: 'Bitácora de auditoría',
  INSTITUTION_MODULE: 'Módulo de la institución',
  INSTITUTION_PARAMETER: 'Parámetro de la institución',
  USER_SESSIONS: 'Sesiones de una persona',
  USER_ACCOUNT: 'Cuenta de una persona',
  USER_PERMISSIONS: 'Roles y permisos de una persona',
}

const PURPOSE_NAMES: Record<string, string> = {
  READ_PROFILE: 'Ver la ficha',
  READ_ATTENDANCE: 'Ver la asistencia',
  READ_GRADES: 'Ver las calificaciones',
  GRADE_CORRECTION: 'Corregir una calificación',
  READ_AUDIT_LOG: 'Consultar la bitácora',
  MODULE_ACTIVATION: 'Activar un módulo',
  MODULE_DEACTIVATION: 'Desactivar un módulo',
  SESSION_REVOCATION: 'Revocar las sesiones',
  ACCOUNT_CREATION: 'Crear una cuenta',
  ROLE_CHANGE: 'Cambiar los roles',
  PERMISSION_CHANGE: 'Cambiar un permiso',
  PARAMETER_CHANGE: 'Cambiar un parámetro',
  PARAMETER_ARCHIVAL: 'Archivar una versión de un parámetro',
}

const FIELD_NAMES: Record<string, string> = {
  score: 'Nota',
  sessions: 'Sesiones',
  account: 'Cuenta',
  role: 'Rol',
  'parameter.GRADING_PERIODS': 'Periodos de calificación',
}

// A permission that was given to one person, or taken away from them: `permission.<effect>:<code>`.
const PERMISSION_FIELD = /^permission\.(grant|deny):(.+)$/

// A name that this version does not know is shown as the service sends it.
export const producerText = (producer: string) => PRODUCER_NAMES[producer] ?? producer
export const resourceText = (type: string) => RESOURCE_NAMES[type] ?? type
export const purposeText = (purpose: string) => PURPOSE_NAMES[purpose] ?? purpose

export function fieldText(field: string) {
  if (field.startsWith('module.')) return `Módulo ${field.slice('module.'.length)}`
  const permission = PERMISSION_FIELD.exec(field)
  if (permission) {
    const kind = permission[1] === 'deny' ? 'Denegación' : 'Permiso directo'
    return `${kind}: ${permissionLabel(permission[2]!)}`
  }
  return FIELD_NAMES[field] ?? field
}

/** A value that the derived records carry, in words. */
const VALUE_NAMES: Record<string, string> = { ACTIVE: 'Activo', INACTIVE: 'Inactivo', REVOKED: 'Revocadas', CREATED: 'Creada' }

/** The value of the grading periods travels as the JSON that tenant-service keeps. */
function periodsValue(value: string) {
  try {
    const { count, type } = JSON.parse(value) as { count?: unknown; type?: string }
    const name = type ? PERIOD_TYPE_NAMES[type as keyof typeof PERIOD_TYPE_NAMES] : undefined
    return typeof count === 'number' && name ? `${count} periodos · ${name}` : value
  } catch {
    return value
  }
}

/** The reach of a permission travels as letters, such as `it`. */
function scopesValue(value: string) {
  const names = [...value].map((letter) => SCOPE_LABELS[letter as keyof typeof SCOPE_LABELS])
  return names.every(Boolean) ? names.join(', ') : value
}

/** The value of one field in words; what this version does not know is shown as it comes. */
export function valueText(value: string, field = '') {
  if (field === 'role') return isBaseRole(value) ? INSTITUTION_ROLES[value] : value.startsWith('CUSTOM:') ? 'Rol personalizado' : value
  if (PERMISSION_FIELD.test(field)) return scopesValue(value)
  if (field.startsWith('parameter.')) return periodsValue(value)
  return VALUE_NAMES[value] ?? value
}

export const ANOMALY_NAMES: Record<AnomalyType, string> = {
  UNUSUAL_ACCESS_VOLUME: 'Accesos fuera de lo habitual',
  SEQUENCE_GAP: 'Registros que faltan',
  SILENT_PRODUCER: 'Un servicio dejó de publicar',
  INTEGRITY_FAILURE: 'La cadena no coincide',
}

const number = (value: unknown) => (typeof value === 'number' ? value : Number(value))

/** What the detection measured, in a sentence. The service sends the numbers; the words are the client's. */
export function anomalyText(alert: AnomalyAlert): string {
  const { details } = alert
  switch (alert.type) {
    case 'UNUSUAL_ACCESS_VOLUME':
      return `Vio ${number(details.count)} registros en ${number(details.windowMinutes)} minutos; lo habitual es hasta ${number(details.threshold)}.`
    case 'SEQUENCE_GAP': {
      const missing = Array.isArray(details.missing) ? details.missing.join(', ') : ''
      return `Al servicio le faltan los números ${missing} de su secuencia: puede haber registros que no llegaron.`
    }
    case 'SILENT_PRODUCER':
      return `Con tráfico antes, no publica nada desde hace ${number(details.silentMinutes)} minutos.`
    case 'INTEGRITY_FAILURE':
      return `La verificación periódica falló desde el registro ${number(details.firstBrokenRecordNumber)}.`
  }
}

export const VERIFICATION_REASONS: Record<VerificationReason, string> = {
  RECORD_HASH_MISMATCH: 'El contenido de un registro ya no coincide con su huella: alguien lo cambió.',
  CHAIN_LINK_BROKEN: 'Un registro no enlaza con el anterior.',
  MISSING_RECORD: 'Falta un registro de la cadena.',
  CHECKPOINT_SIGNATURE_INVALID: 'La firma de un punto de control no es válida.',
  CHECKPOINT_CHAIN_BROKEN: 'Falta un punto de control o no enlaza con el anterior.',
  CHECKPOINT_MISMATCH: 'Un punto de control no coincide con los registros que cubre.',
}

/** The result of a verification in a sentence. */
export function verificationText(result: IntegrityVerification): string {
  const range = `del registro ${result.checkedFrom} al ${result.checkedTo}`
  const checked = result.checkpointsChecked
  if (result.intact) {
    const checkpoints = checked === 1 ? '1 punto de control comprobado' : `${checked} puntos de control comprobados`
    return `La cadena está intacta ${range}, con ${checkpoints}.`
  }
  const where =
    result.firstBrokenRecordNumber !== undefined
      ? `el registro ${result.firstBrokenRecordNumber}`
      : `el punto de control ${result.firstBrokenCheckpointNumber}`
  return `La cadena se rompe en ${where}. ${result.reason ? VERIFICATION_REASONS[result.reason] : ''}`.trim()
}

/** The roles of an access in words; a custom role has no name here. */
export function rolesText(roles: readonly string[]) {
  if (roles.length === 0) return 'Sin rol registrado'
  return roles.map((role) => (isBaseRole(role) ? INSTITUTION_ROLES[role] : 'Rol personalizado')).join(', ')
}

/** How long is left to tell those affected by a breach, seen from `now`. */
export function noticeText(deadline: string, now = Date.now()) {
  const left = Date.parse(deadline) - now
  if (left <= 0) return 'El plazo de 24 horas para avisar ya venció.'
  const minutes = Math.floor(left / 60_000)
  if (minutes < 60) return `Quedan ${minutes} min para avisar a los afectados.`
  return `Quedan ${Math.floor(minutes / 60)} h para avisar a los afectados.`
}

/** The first characters of an identifier, to read it in a table without losing the way to tell two apart. */
export const shortId = (id: string) => id.slice(0, 8)
