import { listUsers } from '@mentorapredict/core/identity/api'
import { shortId } from '@mentorapredict/core/audit/texts'
import type { AuditRecord } from '@mentorapredict/core/audit/api'
import { useCallback, useMemo } from 'react'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'

/**
 * The people of the institution, to say who did something. It is best effort: if the users cannot be read,
 * the screens still work and show the start of the identifier.
 */
export function useActors() {
  const api = useApi()
  const load = useCallback(() => listUsers(api), [api])
  const { result } = useQuery(load)
  return useMemo(() => {
    const users = result?.ok ? result.data.users : []
    const names = new Map(users.map((user) => [user.userId, user.name]))
    return {
      users,
      /** The name of a person, or the start of their identifier if they are not known. */
      person: (id: string) => names.get(id) ?? `Persona ${shortId(id)}`,
      /** Who did it, in words, for a record. */
      actor: (record: Pick<AuditRecord, 'actorType' | 'actorId'>) => {
        if (record.actorType === 'SYSTEM') return 'El sistema'
        if (!record.actorId) return record.actorType === 'SERVICE' ? 'Un servicio' : 'Alguien'
        return names.get(record.actorId) ?? `Persona ${shortId(record.actorId)}`
      },
    }
  }, [result])
}
