import { shortId } from '@mentorapredict/core/audit/texts'
import { listUsers } from '@mentorapredict/core/identity/api'
import { useCallback, useMemo } from 'react'
import { useApi } from '@/workspace/SessionContext'
import { useLoad } from './useLoad'

/** The name of a person, best effort: without the list of users the start of the identifier is shown. */
export function useActorName() {
  const api = useApi()
  const load = useCallback(() => listUsers(api), [api])
  const { result } = useLoad(load)
  return useMemo(() => {
    const names = new Map((result?.ok ? result.data.users : []).map((user) => [user.userId, user.name]))
    return (id: string | undefined) => (id ? (names.get(id) ?? `Persona ${shortId(id)}`) : 'El sistema')
  }, [result])
}
