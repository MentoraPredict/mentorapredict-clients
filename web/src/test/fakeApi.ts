import { vi } from 'vitest'
import { createApiClient } from '@/api/client'

type Reply = { status: number; body?: unknown } | 'network-error'

const INSTALLATION = 'GET /v1/modules'

const routeOf = (input: Parameters<typeof fetch>[0], init?: RequestInit) =>
  `${init?.method} ${String(input).replace(/^\/api/, '')}`

/**
 * A fake server behind the real API client. Each route ("GET /v1/roles") has a queue of replies and
 * the last one repeats. A route without replies answers 503.
 */
export function createFakeApi(routes: Record<string, Reply | Reply[]> = {}) {
  const queues = new Map(
    Object.entries(routes).map(([route, replies]) => [route, [replies].flat()]),
  )

  const fetcher = vi.fn<typeof fetch>((input, init) => {
    const queue = queues.get(routeOf(input, init))
    const reply = (queue && queue.length > 1 ? queue.shift() : queue?.[0]) ?? { status: 503 }
    if (reply === 'network-error') return Promise.reject(new TypeError('Failed to fetch'))
    return Promise.resolve(
      new Response(reply.body === undefined ? null : JSON.stringify(reply.body), { status: reply.status }),
    )
  })

  /** Bodies sent to a route, in order. */
  const sent = (route: string) =>
    fetcher.mock.calls
      .filter(([input, init]) => routeOf(input, init) === route)
      .map(([, init]) => (init?.body ? (JSON.parse(String(init.body)) as unknown) : undefined))

  // The application asks for the installation on its own. Unless a test answers that route, it does
  // not count as a call of the screen under test.
  const server: typeof fetch = (input, init) =>
    routeOf(input, init) === INSTALLATION && !queues.has(INSTALLATION)
      ? Promise.resolve(new Response(null, { status: 503 }))
      : fetcher(input, init)

  return { api: createApiClient('/api', () => Promise.resolve('fake-token'), server), fetcher, sent }
}
