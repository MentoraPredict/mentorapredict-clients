import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApiClient } from './api'

const BASE = 'https://api.example.test'

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const clientWith = (fetcher: typeof fetch, token: string | null = 'token') =>
  createApiClient(BASE, async () => token, fetcher)

afterEach(() => {
  vi.useRealTimers()
})

describe('createApiClient', () => {
  it('sends the token in the header, without cookies, and the body as JSON', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => json(201, { id: 'a' }))

    const result = await clientWith(fetcher).send('POST', '/v1/roles', { name: 'Tutor' })

    expect(result).toEqual({ ok: true, status: 201, data: { id: 'a' } })
    const [url, init] = fetcher.mock.calls[0]!
    expect(url).toBe(`${BASE}/v1/roles`)
    expect(init).toMatchObject({ method: 'POST', credentials: 'omit', body: '{"name":"Tutor"}' })
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer token', 'Content-Type': 'application/json' })
  })

  it('does not declare a content type without a body', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => json(200, {}))

    await clientWith(fetcher).send('GET', '/v1/roles')

    const init = fetcher.mock.calls[0]![1]
    expect(init?.headers).not.toHaveProperty('Content-Type')
    expect(init).not.toHaveProperty('body')
  })

  it('does not call the server without a token', async () => {
    const fetcher = vi.fn<typeof fetch>()

    const result = await clientWith(fetcher, null).send('GET', '/v1/roles')

    expect(result).toEqual({ ok: false, failure: 'unauthenticated', body: null })
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('reads a token that cannot be renewed as an unavailable service, not as a closed session', async () => {
    const fetcher = vi.fn<typeof fetch>()
    const client = createApiClient(BASE, () => Promise.reject(new Error('offline')), fetcher)

    expect(await client.send('GET', '/v1/roles')).toEqual({ ok: false, failure: 'unavailable', body: null })
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('sends the idempotency key only when the caller asks for it', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => json(201, { id: 'a' }))
    const client = clientWith(fetcher)

    await client.send('POST', '/v1/aulas', {}, { idempotencyKey: 'key-1' })
    await client.send('POST', '/v1/aulas', {})

    expect(fetcher.mock.calls[0]![1]?.headers).toMatchObject({ 'Idempotency-Key': 'key-1' })
    expect(fetcher.mock.calls[1]![1]?.headers).not.toHaveProperty('Idempotency-Key')
  })

  it('keeps the token renewal failure even when the caller asks for idempotency', async () => {
    const fetcher = vi.fn<typeof fetch>()
    const client = createApiClient(BASE, () => Promise.reject(new Error('offline')), fetcher)

    expect(await client.send('POST', '/v1/aulas', {}, { idempotencyKey: 'key-1' })).toEqual({
      ok: false,
      failure: 'unavailable',
      body: null,
    })
    expect(fetcher).not.toHaveBeenCalled()
  })

  it.each([
    [400, 'invalid'],
    [401, 'unauthenticated'],
    [403, 'forbidden'],
    [404, 'not-found'],
    [409, 'conflict'],
    [422, 'unprocessable'],
    [502, 'unavailable'],
    [503, 'unavailable'],
    [504, 'unavailable'],
    [500, 'unexpected'],
  ])('reads status %i as %s and keeps the body', async (status, failure) => {
    const result = await clientWith(async () => json(status, { detail: 'x' })).send('GET', '/v1/roles')

    expect(result).toEqual({ ok: false, failure, body: { detail: 'x' } })
  })

  it('accepts a 204 response without a body', async () => {
    const result = await clientWith(async () => new Response(null, { status: 204 })).send('POST', '/v1/password-changes', {})
    expect(result).toEqual({ ok: true, status: 204, data: undefined })
  })

  it('does not accept a success without JSON', async () => {
    const result = await clientWith(async () => new Response('<html></html>', { status: 200 })).send('GET', '/')

    expect(result).toEqual({ ok: false, failure: 'unexpected', body: null })
  })

  it('reads a network error as unavailable', async () => {
    const result = await clientWith(async () => {
      throw new TypeError('network')
    }).send('GET', '/')

    expect(result).toEqual({ ok: false, failure: 'unavailable', body: null })
  })

  it('stops waiting after the time limit', async () => {
    vi.useFakeTimers()
    const never: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))))

    const pending = clientWith(never).send('GET', '/')
    await vi.advanceTimersByTimeAsync(15_000)

    expect(await pending).toEqual({ ok: false, failure: 'unavailable', body: null })
  })

  it('waits longer when the caller asks for it', async () => {
    vi.useFakeTimers()
    let signal: AbortSignal | null | undefined
    const never: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) => {
        signal = init?.signal
        signal?.addEventListener('abort', () => reject(new Error('aborted')))
      })

    const pending = clientWith(never).send('PUT', '/', {}, { timeoutMs: 60_000 })
    await vi.advanceTimersByTimeAsync(59_000)
    expect(signal?.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(1_000)

    expect(await pending).toEqual({ ok: false, failure: 'unavailable', body: null })
  })

  it('uses the fetch of the platform when none is given', async () => {
    const fetcher = vi.fn(async () => json(200, { ok: 1 }))
    vi.stubGlobal('fetch', fetcher)

    const result = await createApiClient(BASE, async () => 'token').send('GET', '/')

    expect(result.ok).toBe(true)
    expect(fetcher).toHaveBeenCalledOnce()
    vi.unstubAllGlobals()
  })
})
