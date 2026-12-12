const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The API identifies sections, subjects and students with a UUID. */
export function isUuid(value: string) {
  return UUID.test(value.trim())
}

/** The service accepts school years between 2000 and 2100. */
export function isSchoolYear(value: string) {
  const year = Number(value)
  return Number.isInteger(year) && year >= 2000 && year <= 2100
}
