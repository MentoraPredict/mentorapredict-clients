import { describe, expect, it, vi } from 'vitest'
import { createLocalSessionApi } from './localSession'

const session = { accessToken: 'access', tokenType: 'Bearer', expiresAt: '2026-12-05T12:05:00Z', refreshExpiresAt: '2026-12-05T12:30:00Z' }
const request = { methodId: 'method', username: 'user', password: 'secret' }

describe('local session API', () => {
  it.each([[400, 'invalid'], [401, 'rejected'], [403, 'temporary-password'], [422, 'invalid-password'], [429, 'rate-limited'], [503, 'unavailable'], [500, 'unexpected']] as const)(
    'maps sign-in status %i to %s', async (status, expected) => {
      const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status }))
      expect(await createLocalSessionApi('/api', 'WEB', fetcher).signIn(request)).toEqual({ status: expected })
    },
  )

  it('uses the web cookie and CSRF header without authorization', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(session), { status: 200 }))
    const api = createLocalSessionApi('/api', 'WEB', fetcher)
    expect(await api.signIn(request)).toEqual({ status: 'success', session })
    expect(fetcher).toHaveBeenCalledWith('/api/v1/sessions', expect.objectContaining({
      credentials: 'include',
      headers: { Accept: 'application/json', 'X-Mentora-CSRF': '1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...request, client: 'WEB' }),
    }))
    await api.renew()
    expect(fetcher).toHaveBeenLastCalledWith('/api/v1/sessions/renewal', expect.not.objectContaining({ body: expect.anything() }))
  })

  it('requires a mobile refresh token and sends it in the body', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ ...session, refreshToken: 'rotated' }), { status: 200 }))
    const api = createLocalSessionApi('/api', 'MOBILE', fetcher)
    expect((await api.renew('old')).status).toBe('success')
    expect(fetcher).toHaveBeenCalledWith('/api/v1/sessions/renewal', expect.objectContaining({ credentials: 'omit', body: JSON.stringify({ refreshToken: 'old' }) }))
    fetcher.mockResolvedValueOnce(new Response(JSON.stringify(session), { status: 200 }))
    expect(await api.signIn(request)).toEqual({ status: 'unexpected' })
  })

  it('closes a session without an authorization header', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }))
    expect(await createLocalSessionApi('/api', 'MOBILE', fetcher).close('refresh')).toBe('closed')
    expect(fetcher).toHaveBeenCalledWith('/api/v1/sessions/closure', expect.objectContaining({ body: JSON.stringify({ refreshToken: 'refresh' }) }))
  })
})

import { createLocalSession, type LocalSessionApi } from './localSession'

describe('local session rotation', () => {
  it('shares one renewal for concurrent calls and saves the rotated token before use', async () => {
    const events: string[] = []
    const mobileSession = { ...session, expiresAt: '2099-01-01T00:00:00Z', refreshToken: 'new' }
    const api: LocalSessionApi = {
      signIn: vi.fn(), redeem: vi.fn(),
      renew: vi.fn(async () => { events.push('renew'); return { status: 'success' as const, session: mobileSession } }),
      close: vi.fn(),
    }
    const store = { read: vi.fn(async () => 'old'), write: vi.fn(async () => { events.push('write') }), clear: vi.fn(async () => {}) }
    const local = createLocalSession(api, 'MOBILE', store)
    const [a, b] = await Promise.all([local.getAccessToken(), local.getAccessToken()])
    expect([a, b]).toEqual(['access', 'access'])
    expect(api.renew).toHaveBeenCalledTimes(1)
    expect(events).toEqual(['renew', 'write'])
  })

  it('clears the secure store and closes with the stored refresh token', async () => {
    const api: LocalSessionApi = { signIn: vi.fn(), redeem: vi.fn(), renew: vi.fn(), close: vi.fn(async () => 'closed' as const) }
    const store = { read: vi.fn(async () => 'refresh'), write: vi.fn(async () => {}), clear: vi.fn(async () => {}) }
    await createLocalSession(api, 'MOBILE', store).signOut()
    expect(store.clear).toHaveBeenCalledOnce()
    expect(api.close).toHaveBeenCalledWith('refresh')
  })
})

describe('local session error handling', () => {
  it.each([[400, 'invalid'], [503, 'unavailable'], [500, 'unexpected']] as const)('maps closure status %i', async (status, expected) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status }))
    expect(await createLocalSessionApi('', 'WEB', fetcher).close()).toBe(expected)
  })

  it('times out a request when the service does not respond', async () => {
    vi.useFakeTimers()
    try {
      const fetcher: typeof fetch = (_input, init) => new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('timeout')))
      })
      const result = createLocalSessionApi('', 'WEB', fetcher).signIn(request)
      await vi.advanceTimersByTimeAsync(15_000)
      expect((await result).status).toBe('unavailable')
    } finally {
      vi.useRealTimers()
    }
  })

  it('returns unavailable on network failure', async () => {
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error('offline'))
    const api = createLocalSessionApi('', 'WEB', fetcher)
    expect((await api.signIn(request)).status).toBe('unavailable')
    expect((await api.renew()).status).toBe('unavailable')
    expect(await api.close()).toBe('unavailable')
  })

  it('refuses malformed success responses', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 200 }))
    expect((await createLocalSessionApi('', 'WEB', fetcher).signIn(request)).status).toBe('unexpected')
  })

  it('clears a rejected mobile refresh token', async () => {
    const api: LocalSessionApi = { signIn: vi.fn(), redeem: vi.fn(), renew: vi.fn(async () => ({ status: 'rejected' as const })), close: vi.fn() }
    const store = { read: vi.fn(async () => 'old'), write: vi.fn(async () => {}), clear: vi.fn(async () => {}) }
    const local = createLocalSession(api, 'MOBILE', store)
    expect(await local.getAccessToken()).toBeNull()
    expect(store.clear).toHaveBeenCalledOnce()
  })

  it('does not send a renewal when mobile has no token', async () => {
    const api: LocalSessionApi = { signIn: vi.fn(), redeem: vi.fn(), renew: vi.fn(), close: vi.fn() }
    const store = { read: vi.fn(async () => null), write: vi.fn(async () => {}), clear: vi.fn(async () => {}) }
    expect((await createLocalSession(api, 'MOBILE', store).resume()).status).toBe('rejected')
    expect(api.renew).not.toHaveBeenCalled()
  })

  it('does not expose a session when secure storage fails', async () => {
    const reply = { ...session, expiresAt: '2099-01-01T00:00:00Z', refreshToken: 'new' }
    const api: LocalSessionApi = { signIn: vi.fn(async () => ({ status: 'success' as const, session: reply })), redeem: vi.fn(), renew: vi.fn(), close: vi.fn() }
    const store = { read: vi.fn(async () => null), write: vi.fn(async () => { throw new Error('storage') }), clear: vi.fn(async () => {}) }
    expect((await createLocalSession(api, 'MOBILE', store).signIn(request)).status).toBe('unavailable')
    expect(store.clear).toHaveBeenCalledOnce()
  })

  it('reports an unsuccessful server closure after forgetting the local token', async () => {
    const api: LocalSessionApi = { signIn: vi.fn(), redeem: vi.fn(), renew: vi.fn(), close: vi.fn(async () => 'unavailable' as const) }
    const store = { read: vi.fn(async () => 'old'), write: vi.fn(async () => {}), clear: vi.fn(async () => {}) }
    await expect(createLocalSession(api, 'MOBILE', store).signOut()).rejects.toThrow('Session closure unavailable')
    expect(store.clear).toHaveBeenCalledOnce()
  })

  it('reports unavailable without ending a session on a renewal failure', async () => {
    const api: LocalSessionApi = { signIn: vi.fn(), redeem: vi.fn(), renew: vi.fn(async () => ({ status: 'unavailable' as const })), close: vi.fn() }
    const store = { read: vi.fn(async () => 'old'), write: vi.fn(async () => {}), clear: vi.fn(async () => {}) }
    await expect(createLocalSession(api, 'MOBILE', store).getAccessToken()).rejects.toThrow()
    expect(store.clear).not.toHaveBeenCalled()
  })
})

describe('shared web cookie rotation', () => {
  it('serializes renewal across two sessions sharing the browser lock', async () => {
    let releaseFirst!: () => void
    let started!: () => void
    const firstStarted = new Promise<void>((resolve) => { started = resolve })
    const firstMayFinish = new Promise<void>((resolve) => { releaseFirst = resolve })
    let active = 0
    let highest = 0
    let calls = 0
    const api: LocalSessionApi = {
      signIn: vi.fn(), redeem: vi.fn(), close: vi.fn(),
      renew: vi.fn(async () => {
        active += 1
        highest = Math.max(highest, active)
        calls += 1
        if (calls === 1) { started(); await firstMayFinish }
        active -= 1
        return { status: 'success' as const, session: { ...session, expiresAt: '2099-01-01T00:00:00Z' } }
      }),
    }
    let tail = Promise.resolve()
    const lock = <T>(operation: () => Promise<T>): Promise<T> => {
      const next = tail.then(operation)
      tail = next.then(() => undefined, () => undefined)
      return next
    }
    const first = createLocalSession(api, 'WEB', null, lock).resume()
    await firstStarted
    const second = createLocalSession(api, 'WEB', null, lock).resume()
    releaseFirst()
    expect((await Promise.all([first, second])).map((result) => result.status)).toEqual(['success', 'success'])
    expect(highest).toBe(1)
    expect(api.renew).toHaveBeenCalledTimes(2)
  })
})

describe('a temporary token', () => {
  const api = () => ({ signIn: vi.fn(), redeem: vi.fn(), renew: vi.fn(), close: vi.fn() }) satisfies LocalSessionApi

  it('is used until it expires and is never renewed or closed', async () => {
    const calls = api()
    const session = createLocalSession(calls, 'WEB', null)
    session.adopt('emergency', Date.now() + 10_000)
    expect(await session.getAccessToken()).toBe('emergency')
    session.adopt('expired', Date.now() - 1)
    expect(await session.getAccessToken()).toBeNull()
    await session.signOut()
    expect(calls.renew).not.toHaveBeenCalled()
    expect(calls.close).not.toHaveBeenCalled()
  })
})
