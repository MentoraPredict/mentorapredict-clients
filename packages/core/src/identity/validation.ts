const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export const isUuid = (value: string) => UUID.test(value)

/** Only to catch typing mistakes. The server validates. */
export function isEmail(value: string) {
  if (value.length > 254 || /\s/.test(value)) return false
  const [local, domain, ...rest] = value.split('@')
  // One "@", and a domain with a dot inside it.
  return !!local && !!domain && rest.length === 0 && domain.slice(1, -1).includes('.')
}
