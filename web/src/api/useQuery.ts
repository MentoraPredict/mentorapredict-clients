import { useCallback, useEffect, useState } from 'react'
import type { ApiResult } from './client'

/** Loads data when a screen opens. `load` must be stable (useCallback). */
export function useQuery<T>(load: () => Promise<ApiResult<T>>) {
  const [attempt, setAttempt] = useState(0)
  const [answer, setAnswer] = useState<{ attempt: number; result: ApiResult<T> } | null>(null)

  useEffect(() => {
    let current = true
    void load().then((result) => {
      if (current) setAnswer({ attempt, result })
    })
    return () => {
      current = false
    }
  }, [load, attempt])

  const reload = useCallback(() => setAttempt((value) => value + 1), [])
  // While a reload runs, the old answer is not shown as if it were new.
  return { result: answer?.attempt === attempt ? answer.result : null, reload }
}
