import { describe, expect, it, vi } from 'vitest'
import { createEmergencyApi } from './emergency'

const credentials = { username: 'rescate', password: 'una-clave-muy-larga', code: '123456' }

const answering = (status: number, body?: unknown) =>
  vi.fn<typeof fetch>(async () => new Response(body === undefined ? null : JSON.stringify(body), { status }))

describe('emergency access', () => {
  it('signs in without cookies or a token', async () => {
    const fetcher = answering(200, { accessToken: 'jwt', tokenType: 'Bearer', expiresAt: '2026-12-14T12:05:00Z' })
    const result = await createEmergencyApi('https://api', fetcher).signIn(credentials)
    expect(result.ok && result.data.accessToken).toBe('jwt')
    const [url, init] = fetcher.mock.calls[0]!
    expect(url).toBe('https://api/v1/emergency-sessions')
    expect(init?.credentials).toBe('omit')
    expect(init?.headers).not.toHaveProperty('Authorization')
  })

  it('enrols the second factor and confirms it', async () => {
    const api = createEmergencyApi('', answering(201, { secret: 'ABC', provisioningUri: 'otpauth://totp/x' }))
    const begun = await api.begin({ username: 'rescate', activationSecret: 's', password: credentials.password })
    expect(begun.ok && begun.data.secret).toBe('ABC')
    const confirmed = await createEmergencyApi('', answering(204)).confirm(credentials)
    expect(confirmed.ok).toBe(true)
  })

  it.each([
    [400, 'invalid'],
    [401, 'rejected'],
    [422, 'invalid-password'],
    [503, 'unavailable'],
    [500, 'unexpected'],
  ])('names the failure of a %i', async (status, failure) => {
    const result = await createEmergencyApi('', answering(status, {})).signIn(credentials)
    expect(!result.ok && result.failure).toBe(failure)
  })

  it('does not accept a success without the token', async () => {
    const result = await createEmergencyApi('', answering(200, {})).signIn(credentials)
    expect(!result.ok && result.failure).toBe('unexpected')
  })

  it('says that the service is unavailable when nothing answers', async () => {
    const result = await createEmergencyApi('', () => Promise.reject(new TypeError('offline'))).signIn(credentials)
    expect(!result.ok && result.failure).toBe('unavailable')
  })
})
