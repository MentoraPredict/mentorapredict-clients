import { describe, expect, it, vi } from 'vitest'
import { createLocalSession, createLocalSessionApi } from './localSession'
import { base64Url, codeVerifierFrom, redirectSignInUrl } from './redirectSignIn'

const session = { accessToken: 'access', tokenType: 'Bearer', expiresAt: '2099-01-01T00:00:00Z', refreshExpiresAt: '2099-01-01T00:30:00Z' }
const grant = { code: 'one-time', codeVerifier: 'verifier' }
const answer = (body: object) => new Response(JSON.stringify(body), { status: 200 })

describe('redirect sign-in', () => {
  it('writes base64url without padding', () => {
    expect(base64Url('ab+/cd==')).toBe('ab-_cd')
    expect(codeVerifierFrom(new Uint8Array(32).fill(251))).toMatch(/^[A-Za-z0-9_-]{43}$/)
  })

  it('opens the service with the address of the application and the challenge', () => {
    const url = redirectSignInUrl('/api', { methodId: 'm', client: 'MOBILE', returnUri: 'mentorapredict://callback', codeChallenge: 'hash' })
    expect(url).toBe('/api/v1/redirect-sign-ins?methodId=m&client=MOBILE&returnUri=mentorapredict%3A%2F%2Fcallback&codeChallenge=hash')
  })

  it('exchanges the code on the web with the cookie and the CSRF header', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(answer(session))
    expect(await createLocalSessionApi('/api', 'WEB', fetcher).redeem(grant)).toEqual({ status: 'success', session })
    expect(fetcher).toHaveBeenCalledWith('/api/v1/redirect-sign-ins/sessions', expect.objectContaining({
      credentials: 'include',
      headers: { Accept: 'application/json', 'X-Mentora-CSRF': '1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...grant, client: 'WEB' }),
    }))
  })

  it.each([[401, 'rejected'], [503, 'unavailable']] as const)('maps status %i of the exchange to %s', async (status, expected) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status }))
    expect(await createLocalSessionApi('', 'MOBILE', fetcher).redeem(grant)).toEqual({ status: expected })
  })

  it('does not fail when the service cannot be reached', async () => {
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline'))
    expect(await createLocalSessionApi('', 'WEB', fetcher).redeem(grant)).toEqual({ status: 'unavailable' })
  })

  it('keeps the session of the code like any other sign-in', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(answer({ ...session, refreshToken: 'refresh' }))
    const store = { read: vi.fn(async () => 'refresh'), write: vi.fn(async () => {}), clear: vi.fn(async () => {}) }
    const local = createLocalSession(createLocalSessionApi('', 'MOBILE', fetcher), 'MOBILE', store)
    expect((await local.signInWithCode(grant)).status).toBe('success')
    expect(store.write).toHaveBeenCalledWith('refresh')
    expect(await local.getAccessToken()).toBe('access')
    expect(fetcher).toHaveBeenCalledOnce()
  })
})
