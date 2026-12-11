import { describe, expect, it, vi } from 'vitest'
import { createApiForwarder, type TokenStore } from '../src/api'

function memoryStore(initial: string | null = null) {
  let token = initial
  const store: TokenStore = {
    read: () => token,
    write: (next) => void (token = next),
    clear: () => void (token = null),
  }
  return store
}

function setUp(answer: () => Response, token: string | null = null) {
  const store = memoryStore(token)
  const fetcher = vi.fn<typeof fetch>(async () => answer())
  const forward = createApiForwarder('https://api.example.test/qa', store, fetcher)
  const sent = () => {
    const [address, init] = fetcher.mock.calls[0]!
    return { address, init: init!, headers: init!.headers as Headers }
  }
  return { store, forward, sent }
}

const ok = () => new Response('{}', { status: 200 })
const ask = (path: string, init?: RequestInit) => new Request(`app://localhost/api${path}`, init)

describe('forwarding to the API', () => {
  it('asks the service with the headers of the request, except those of the window', async () => {
    const { forward, sent } = setUp(ok)

    await forward(
      ask('/v1/users?page=2', {
        headers: { authorization: 'Bearer a', origin: 'app://localhost', cookie: 'x=1', 'sec-fetch-site': 'same-origin' },
      }),
    )

    expect(sent().address).toBe('https://api.example.test/qa/v1/users?page=2')
    expect([...sent().headers.keys()]).toEqual(['authorization'])
    expect(sent().init.body).toBeUndefined()
  })

  it('keeps the refresh token of the cookie and never hands it to the window', async () => {
    const { forward, store } = setUp(
      () =>
        new Response('{}', {
          headers: { 'set-cookie': 'mentora_refresh=r1; Path=/qa/v1/sessions; Max-Age=36000; HttpOnly; Secure' },
        }),
    )

    const answer = await forward(ask('/v1/sessions', { method: 'POST', body: '{"client":"WEB"}' }))

    expect(store.read()).toBe('r1')
    expect(answer.headers.get('set-cookie')).toBeNull()
  })

  it('sends the cookie only to the routes of the sessions', async () => {
    const renewal = setUp(ok, 'r1')
    await renewal.forward(ask('/v1/sessions/renewal', { method: 'POST' }))
    expect(renewal.sent().headers.get('cookie')).toBe('mentora_refresh=r1')

    const other = setUp(ok, 'r1')
    await other.forward(ask('/v1/sessions-report'))
    expect(other.sent().headers.get('cookie')).toBeNull()
  })

  it('forgets the token when the service clears the cookie', async () => {
    const { forward, store } = setUp(
      () => new Response(null, { status: 204, headers: { 'set-cookie': 'mentora_refresh=; Max-Age=0; Path=/v1/sessions' } }),
      'r1',
    )

    const answer = await forward(ask('/v1/sessions/closure', { method: 'POST' }))

    expect(answer.status).toBe(204)
    expect(store.read()).toBeNull()
  })

  it('answers that the service is unavailable when it cannot be reached', async () => {
    const { forward } = setUp(() => {
      throw new TypeError('offline')
    })

    expect((await forward(ask('/v1/login-methods'))).status).toBe(503)
  })
})
