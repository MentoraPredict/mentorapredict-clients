/*
 * The emergency access of identity-service: a local account with a second factor, for when no other way
 * of signing in works. These routes are public and never send a token or a cookie.
 */

export interface EmergencyCredentials {
  username: string
  password: string
  /** The six digits of the authenticator application. */
  code: string
}

export interface EmergencyActivation {
  username: string
  /** The secret of the installation, known to whoever operates it. */
  activationSecret: string
  password: string
}

export interface EmergencyEnrollment {
  /** Secret in base32 for the authenticator application. It is given only once. */
  secret: string
  /** The same secret as an otpauth address. */
  provisioningUri: string
}

export interface EmergencyToken {
  accessToken: string
  expiresAt: string
}

export type EmergencyFailure = 'rejected' | 'invalid' | 'invalid-password' | 'unavailable' | 'unexpected'

export type EmergencyResult<T> = { ok: true; data: T } | { ok: false; failure: EmergencyFailure }

const FAILURES: Partial<Record<number, EmergencyFailure>> = {
  400: 'invalid',
  401: 'rejected',
  422: 'invalid-password',
  503: 'unavailable',
}

export function createEmergencyApi(baseUrl: string, fetcher: typeof fetch = (input, init) => fetch(input, init)) {
  async function post<T>(path: string, body: unknown, expected: number, read: (data: unknown) => T | null): Promise<EmergencyResult<T>> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15_000)
    try {
      const response = await fetcher(`${baseUrl}${path}`, {
        method: 'POST',
        credentials: 'omit',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      })
      if (response.status !== expected) return { ok: false, failure: FAILURES[response.status] ?? 'unexpected' }
      const data = read(response.status === 204 ? undefined : await response.json().catch(() => null))
      return data === null ? { ok: false, failure: 'unexpected' } : { ok: true, data }
    } catch {
      return { ok: false, failure: 'unavailable' }
    } finally {
      clearTimeout(timer)
    }
  }

  const texts = <T>(data: unknown, ...fields: string[]) =>
    typeof data === 'object' && data !== null && fields.every((field) => typeof (data as Record<string, unknown>)[field] === 'string') ? (data as T) : null

  return {
    /** Creates the first emergency account. It stays pending until `confirm`. */
    begin: (activation: EmergencyActivation) =>
      post('/v1/emergency-activations', activation, 201, (data) => texts<EmergencyEnrollment>(data, 'secret', 'provisioningUri')),
    confirm: (credentials: EmergencyCredentials) => post('/v1/emergency-activations/confirmation', credentials, 204, () => true),
    signIn: (credentials: EmergencyCredentials) =>
      post('/v1/emergency-sessions', credentials, 200, (data) => texts<EmergencyToken>(data, 'accessToken', 'expiresAt')),
  }
}

export type EmergencyApi = ReturnType<typeof createEmergencyApi>
