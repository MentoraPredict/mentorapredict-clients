import type { AccessClaims } from '@mentorapredict/core/claims'
import { resolveAccess, type InstitutionRole } from '@mentorapredict/core/roles'
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Services } from '@/auth/createSession'

interface SessionValue {
  services: Services
  /** Null while nobody is signed in. */
  session: { claims: AccessClaims; roles: InstitutionRole[]; role: InstitutionRole } | null
  signIn(roles: readonly string[]): Promise<void>
  signOut(): Promise<void>
  chooseRole(role: InstitutionRole): void
}

const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ services, children }: { services: Services; children: ReactNode }) {
  const [claims, setClaims] = useState<AccessClaims | null>(null)
  const [chosen, setChosen] = useState<InstitutionRole | null>(null)

  const value = useMemo<SessionValue>(() => {
    const access = claims ? resolveAccess(claims) : null
    const roles = access?.kind === 'institution' ? access.roles : []
    const role = chosen && roles.includes(chosen) ? chosen : roles[0]
    return {
      services,
      session: claims && role ? { claims, roles, role } : null,
      async signIn(requested) {
        if (!services.auth) return
        setClaims((await services.auth.signIn(requested)).claims)
        setChosen(null)
      },
      async signOut() {
        await services.auth?.signOut()
        setClaims(null)
      },
      chooseRole: setChosen,
    }
  }, [services, claims, chosen])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSessionContext() {
  const value = useContext(SessionContext)
  if (!value) throw new Error('SessionProvider is missing.')
  return value
}

/** For screens inside an application, which only open with a session. */
export function useSession() {
  const { session } = useSessionContext()
  if (!session) throw new Error('There is no session.')
  return session
}

export const useApi = () => useSessionContext().services.api
