import { vi } from 'vitest'
import { createApiClient } from '@/api/client'

type Reply = { status: number; body?: unknown } | 'network-error'

/**
 * A fake server behind the real API client. Each route ("GET /v1/roles") has a queue of replies and
 * the last one repeats. A route without replies answers 503.
 */
export function createFakeApi(routes: Record<string, Reply | Reply[]> = {}) {
  const queues = new Map(
    Object.entries(routes).map(([route, replies]) => [route, [replies].flat()]),
  )

  const fetcher = vi.fn<typeof fetch>((input, init) => {
    const route = `${init?.method} ${String(input).replace(/^\/api/, '')}`
    const queue = queues.get(route)
    const reply = (queue && queue.length > 1 ? queue.shift() : queue?.[0]) ?? { status: 503 }
    if (reply === 'network-error') return Promise.reject(new TypeError('Failed to fetch'))
    return Promise.resolve(
      new Response(reply.body === undefined ? null : JSON.stringify(reply.body), { status: reply.status }),
    )
  })

  /** Bodies sent to a route, in order. */
  const sent = (route: string) =>
    fetcher.mock.calls
      .filter(([input, init]) => `${init?.method} ${String(input).replace(/^\/api/, '')}` === route)
      .map(([, init]) => (init?.body ? (JSON.parse(String(init.body)) as unknown) : undefined))

  return { api: createApiClient('/api', () => Promise.resolve('fake-token'), fetcher), fetcher, sent }
}
