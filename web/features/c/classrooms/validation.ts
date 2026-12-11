const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const UUID_IN_TEXT = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

/** The API identifies sections, subjects and students with a UUID. */
export function isUuid(value: string) {
  return UUID.test(value.trim())
}

/**
 * Accepts the identifier on its own or inside the shared link, so a teacher can send the link
 * as it is and the student can paste it without editing it.
 */
export function classroomIdFrom(value: string) {
  const clean = value.trim()
  if (!clean) return null
  if (UUID.test(clean)) return clean
  return clean.match(UUID_IN_TEXT)?.[0] ?? null
}

/** The service accepts school years between 2000 and 2100. */
export function isSchoolYear(value: string) {
  const year = Number(value)
  return Number.isInteger(year) && year >= 2000 && year <= 2100
}
