import { afterEach, describe, expect, it, vi } from 'vitest'
import { createLocalWebSession } from './localWebSession'

const payload = btoa(JSON.stringify({ sub: 'user', roles: ['DOC'], idp: 'propio' }))
const accessToken = `header.${payload}.signature`
const response = { accessToken, tokenType: 'Bearer', expiresAt: '2099-01-01T00:00:00Z', refreshExpiresAt: '2099-01-02T00:00:00Z' }

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('local web session', () => {
  it('keeps only a non-sensitive hint and renews under a browser lock', async () => {
    const request = vi.fn(async (_name: string, operation: () => Promise<unknown>) => operation())
    vi.stubGlobal('navigator', { ...navigator, locks: { request } })
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(response), { status: 200 })))
    const local = createLocalWebSession('/api')
    expect((await local.signIn({ methodId: 'method', username: 'user', password: 'secret' })).status).toBe('signed-in')
    expect(localStorage.getItem('mp.local-session-hint')).toBe('1')
    expect(JSON.stringify(localStorage)).not.toContain(accessToken)
    expect(JSON.stringify(localStorage)).not.toContain('secret')
    const reopened = createLocalWebSession('/api')
    expect(reopened.canResume()).toBe(true)
    expect((await reopened.resume()).status).toBe('signed-in')
    expect(request).toHaveBeenCalledWith('mp.local-session-rotation', expect.any(Function))
  })

  it('does not renew when cross-tab locking is unavailable', async () => {
    vi.stubGlobal('navigator', {})
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    expect((await createLocalWebSession('/api').resume()).status).toBe('unavailable')
    expect(fetcher).not.toHaveBeenCalled()
  })
})
