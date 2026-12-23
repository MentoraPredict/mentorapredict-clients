import type { EstadoAsistencia } from '@mentorapredict/core/classroom/api'

export const SERVER_TIME_ZONE = 'America/Guayaquil'
export const SERVER_TIME_ZONE_LABEL = 'America/Guayaquil'

export const ATTENDANCE_STATES = [
  'PRESENTE',
  'ATRASO',
  'FALTA_JUSTIFICADA',
  'FALTA_INJUSTIFICADA',
  'PERMISO',
] as const satisfies readonly EstadoAsistencia[]

export const STATE_LABELS: Record<EstadoAsistencia, string> = {
  PRESENTE: 'Presente',
  ATRASO: 'Atraso',
  FALTA_JUSTIFICADA: 'Falta justificada',
  FALTA_INJUSTIFICADA: 'Falta injustificada',
  PERMISO: 'Permiso',
}

const DATE_ONLY = new Intl.DateTimeFormat('es-EC', {
  dateStyle: 'long',
  timeZone: 'UTC',
})

const SERVER_DATE_TIME = new Intl.DateTimeFormat('es-EC', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: SERVER_TIME_ZONE,
})

const SERVER_DATE = new Intl.DateTimeFormat('es-EC', {
  dateStyle: 'long',
  timeZone: SERVER_TIME_ZONE,
})

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export function formatDateOnly(value: string) {
  if (!ISO_DATE.test(value)) return value
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? value : DATE_ONLY.format(date)
}

export function formatServerDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : SERVER_DATE_TIME.format(date)
}

export function formatServerDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : SERVER_DATE.format(date)
}

export function inputDateValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function todayInputValue(now = new Date()) {
  return inputDateValue(now)
}

export function daysAgoInputValue(days: number, now = new Date()) {
  const date = new Date(now)
  date.setDate(date.getDate() - days)
  return inputDateValue(date)
}

export function isDateInput(value: string) {
  if (!ISO_DATE.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function isDateRangeValid(desde: string, hasta: string) {
  return isDateInput(desde) && isDateInput(hasta) && desde <= hasta
}
