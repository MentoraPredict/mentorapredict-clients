import type { LoginMethod } from '@mentorapredict/core/identity/signIn'
import { useCallback, useEffect, useState } from 'react'
import type { SignInOptions } from './signInOptions'

export function useLoginMethods(load: SignInOptions['loadMethods']) {
  /** Null while the answer has not arrived. */
  const [result, setResult] = useState<LoginMethod[] | 'failed' | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!load) return
    let current = true
    const keep = (next: LoginMethod[] | 'failed') => {
      if (current) setResult(next)
    }
    load().then(
      (methods) => keep(methods ?? 'failed'),
      () => keep('failed'),
    )
    return () => {
      current = false
    }
  }, [load, attempt])

  const retry = useCallback(() => {
    setResult(null)
    setAttempt((previous) => previous + 1)
  }, [])

  return {
    loading: load !== null && result === null,
    failed: result === 'failed',
    methods: Array.isArray(result) ? result : null,
    retry,
  }
}
