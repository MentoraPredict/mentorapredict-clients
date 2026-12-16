import type { ApiResult, Failure } from '@mentorapredict/core/api'
import { useCallback, useState } from 'react'
import { useLoad } from './useLoad'

interface Page<T> {
  items: T[]
  nextCursor?: string | undefined
}

/** The first page of a list of a service, and the ones that the person asks for after it. */
export function usePages<T>(page: (cursor?: string) => Promise<ApiResult<Page<T>>>) {
  const first = useCallback(() => page(), [page])
  const { result, reload } = useLoad(first)
  /** The pages after the first answer; another first answer leaves them behind. */
  const [more, setMore] = useState<{ source: unknown; items: T[]; cursor: string | undefined } | null>(null)
  const [loading, setLoading] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)

  const own = result?.ok && more?.source === result ? more : null
  const items = result?.ok ? [...result.data.items, ...(own?.items ?? [])] : []
  const cursor = own ? own.cursor : result?.ok ? result.data.nextCursor : undefined

  const loadMore = async () => {
    if (!result?.ok || cursor === undefined || loading) return
    setLoading(true)
    setFailure(null)
    const answer = await page(cursor)
    setLoading(false)
    if (!answer.ok) return setFailure(answer.failure)
    setMore({ source: result, items: [...(own?.items ?? []), ...answer.data.items], cursor: answer.data.nextCursor })
  }

  return { result, reload, items, hasMore: cursor !== undefined, loading, failure, loadMore }
}
