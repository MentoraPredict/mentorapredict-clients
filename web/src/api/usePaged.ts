import { useState } from 'react'
import type { ApiResult, Failure } from '@/api/client'
import { useQuery } from '@/api/useQuery'

interface Page<T> {
  items: T[]
  nextCursor?: string | undefined
}

interface More<T> {
  /** The first answer that these pages follow: a new first answer leaves them behind. */
  source: unknown
  items: T[]
  cursor: string | undefined
}

/** The first page of a list of the service and the ones that the person asks for after it, one cursor at a time. */
export function usePaged<T>(first: () => Promise<ApiResult<Page<T>>>, next: (cursor: string) => Promise<ApiResult<Page<T>>>) {
  const { result, reload } = useQuery(first)
  const [more, setMore] = useState<More<T> | null>(null)
  const [loading, setLoading] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)

  const own = result?.ok && more?.source === result ? more : null
  const items = result?.ok ? [...result.data.items, ...(own?.items ?? [])] : []
  const cursor = result?.ok ? (own ? own.cursor : result.data.nextCursor) : undefined

  async function loadMore() {
    if (!result?.ok || cursor === undefined || loading) return
    setLoading(true)
    setFailure(null)
    const answer = await next(cursor)
    setLoading(false)
    if (!answer.ok) return setFailure(answer.failure)
    setMore({ source: result, items: [...(own?.items ?? []), ...answer.data.items], cursor: answer.data.nextCursor })
  }

  return { result, reload, items, hasMore: cursor !== undefined, loadMore, loading, failure }
}
