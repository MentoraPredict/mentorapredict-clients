import type { ApiResult } from '@mentorapredict/core/api'
import { useCallback, useEffect, useState } from 'react'

export interface Loading<T> {
  /** Null while the answer arrives. */
  result: ApiResult<T> | null
  reload: () => void
}

/** Asks the service when the screen opens and every time the person asks again. */
export function useLoad<T>(load: () => Promise<ApiResult<T>>): Loading<T> {
  const [result, setResult] = useState<ApiResult<T> | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    void load().then((answer) => {
      if (current) setResult(answer)
    })
    return () => {
      current = false
    }
  }, [load, attempt])

  const reload = useCallback(() => {
    setResult(null)
    setAttempt((value) => value + 1)
  }, [])

  return { result, reload }
}
