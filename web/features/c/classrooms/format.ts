const DATE = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium' })
const DATE_TIME = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeStyle: 'short' })

/** A classroom date in the language of the interface. */
export function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : DATE.format(date)
}

/** A date with its time, for what was published inside the classroom. */
export function formatDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : DATE_TIME.format(date)
}

/** A display name is optional, so the list never leaves a gap. */
export function memberName(nombreVisible: string | null | undefined) {
  return nombreVisible?.trim() || 'Sin nombre visible'
}
