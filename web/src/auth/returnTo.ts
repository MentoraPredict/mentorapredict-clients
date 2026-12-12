const RESERVED = ['/callback', '/sesion-cerrada']

/** Only paths of this application are accepted, to avoid open redirects. */
export function safeReturnTo(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/'
  if (value.startsWith('//') || value.includes('\\')) return '/'
  const path = value.split(/[?#]/)[0] ?? '/'
  return RESERVED.includes(path) ? '/' : value
}
