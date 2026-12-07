import { describe, expect, it, vi } from 'vitest'
import { createApiClient } from './client'

const reply = (status: number, body: string) => vi.fn<typeof fetch>(() => Promise.resolve(new Response(body, { status })))
const withToken = () => Promise.resolve('token-1')

describe('API client', () => {
  it('sends the token in the header and the body as JSON, without cookies', async () => {
    const fetcher = reply(201, '{"accountId":"a"}')
    const result = await createApiClient('/api', withToken, fetcher).send('POST', '/v1/accounts', { email: 'x@example.test' })

    expect(result).toEqual({ ok: true, status: 201, data: { accountId: 'a' } })
    const [url, init] = fetcher.mock.calls[0]!
    expect(url).toBe('/api/v1/accounts')
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer token-1', 'Content-Type': 'application/json' })
    expect(init?.credentials).toBe('omit')
    expect(init?.body).toBe('{"email":"x@example.test"}')
  })

  it('sends the idempotency key only when the caller asks for it', async () => {
    const fetcher = reply(201, '{"id":"a"}')
    const client = createApiClient('/api', withToken, fetcher)

    await client.send('POST', '/v1/aulas', {}, { idempotencyKey: 'key-1' })
    await client.send('POST', '/v1/aulas', {})

    expect(fetcher.mock.calls[0]![1]?.headers).toMatchObject({ 'Idempotency-Key': 'key-1' })
    expect(fetcher.mock.calls[1]![1]?.headers).not.toHaveProperty('Idempotency-Key')
  })

  it('does not send a request without a token', async () => {
    const fetcher = reply(200, '{}')
    const result = await createApiClient('/api', () => Promise.resolve(null), fetcher).send('GET', '/v1/roles')
    expect(result).toMatchObject({ ok: false, failure: 'unauthenticated' })
    expect(fetcher).not.toHaveBeenCalled()
  })

  it.each([
    [400, 'invalid'],
    [401, 'unauthenticated'],
    [403, 'forbidden'],
    [404, 'not-found'],
    [409, 'conflict'],
    [422, 'unprocessable'],
    [503, 'unavailable'],
    [500, 'unexpected'],
  ])('maps the status %i to "%s"', async (status, failure) => {
    const result = await createApiClient('/api', withToken, reply(status, '')).send('GET', '/v1/roles')
    expect(result).toMatchObject({ ok: false, failure })
  })

  it('treats a network error as unavailable', async () => {
    const fetcher = vi.fn<typeof fetch>(() => Promise.reject(new TypeError('offline')))
    const result = await createApiClient('/api', withToken, fetcher).send('GET', '/v1/roles')
    expect(result).toMatchObject({ ok: false, failure: 'unavailable' })
  })

  it('does not take a page of HTML for a success', async () => {
    const result = await createApiClient('/api', withToken, reply(200, '<!doctype html>')).send('GET', '/v1/roles')
    expect(result).toMatchObject({ ok: false, failure: 'unexpected' })
  })
})
