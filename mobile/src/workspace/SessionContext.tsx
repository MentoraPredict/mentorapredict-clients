import type { PasswordSignIn } from '@mentorapredict/core/identity/signIn'
import type { AccessClaims } from '@mentorapredict/core/claims'
import { resolveAccess, type InstitutionRole } from '@mentorapredict/core/roles'
import { readInstallation } from '@mentorapredict/core/tenant/api'
import type { Installation } from '@mentorapredict/core/tenant/contract'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { ResumeResult, SignInChoice } from '@/auth/authClient'
import type { Services } from '@/auth/createSession'
import { INSTITUTION_NAME } from '@/config'

/** Why nobody is signed in, when there is something to say about it. */
export type SignInProblem =
  | 'expired'
  | 'failed'
  | 'unavailable'
  /** A session is kept on the phone and could not be recovered now. */
  | 'not-resumed'
  /** The account signed in, and has no role in an institution. */
  | 'no-role'

interface SessionValue {
  services: Services
  /** Null while nobody is signed in. */
  session: { claims: AccessClaims; roles: InstitutionRole[]; role: InstitutionRole } | null
  /** A session is being recovered, or the person is signing in. */
  busy: 'resuming' | 'signing-in' | null
  problem: SignInProblem | null
  signIn(choice?: SignInChoice): Promise<void>
  passwordSignIn: PasswordSignIn
  /** Tries again to recover the session kept on the phone. */
  resume(): Promise<void>
  signOut(): Promise<void>
  chooseRole(role: InstitutionRole): void
  /** Optional modules that are on (MPC-655). None while they cannot be known. */
  activeModules: readonly string[]
  institutionName: string
}

const NO_MODULES: readonly string[] = []

const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ services, children }: { services: Services; children: ReactNode }) {
  const [claims, setClaims] = useState<AccessClaims | null>(null)
  const [chosen, setChosen] = useState<InstitutionRole | null>(null)
  const [busy, setBusy] = useState<SessionValue['busy']>(services.auth ? 'resuming' : null)
  const [problem, setProblem] = useState<SignInProblem | null>(null)

  const keepResumed = useCallback((result: ResumeResult) => {
    if (result.status === 'signed-in') setClaims(result.session.claims)
    setProblem(result.status === 'unavailable' ? 'not-resumed' : null)
    setBusy(null)
  }, [])

  useEffect(() => {
    void services.auth?.resume().then(keepResumed, () => keepResumed({ status: 'unavailable' }))
  }, [services, keepResumed])

  useEffect(() => services.auth?.onExpired?.(() => { setClaims(null); setProblem('expired') }), [services])

  // Each session asks again: the answer of the previous one is not used.
  const [installation, setInstallation] = useState<{ claims: AccessClaims; data: Installation | null } | null>(null)
  useEffect(() => {
    if (!claims) return
    let current = true
    void readInstallation(services.api).then((data) => {
      if (current) setInstallation({ claims, data })
    })
    return () => {
      current = false
    }
  }, [services, claims])

  const value = useMemo<SessionValue>(() => {
    const known = installation && installation.claims === claims ? installation.data : null
    const { roles, role } = rolesOf(claims, chosen)
    return {
      services,
      session: claims && role ? { claims, roles, role } : null,
      busy,
      problem: claims && !role ? 'no-role' : problem,
      async signIn(choice) {
        if (!services.auth) return
        setBusy('signing-in')
        setProblem(null)
        const result = await services.auth.signIn(choice)
        setBusy(null)
        if (result.status === 'signed-in') {
          setClaims(result.session.claims)
          setChosen(null)
        } else if (result.status !== 'cancelled') setProblem(result.status)
      },
      async passwordSignIn(credentials) {
        if (!services.auth?.passwordSignIn) return 'unavailable'
        const result = await services.auth.passwordSignIn(credentials)
        if (result.status === 'signed-in') { setClaims(result.session.claims); setChosen(null) }
        return result.status
      },
      async resume() {
        if (!services.auth) return
        setBusy('resuming')
        keepResumed(await services.auth.resume().catch((): ResumeResult => ({ status: 'unavailable' })))
      },
      async signOut() {
        // The screens close at once: forgetting the session on the server can take longer.
        setClaims(null)
        setProblem(null)
        try { await services.auth?.signOut() } catch { setProblem('unavailable') }
      },
      chooseRole: setChosen,
      activeModules: known?.activeModules ?? NO_MODULES,
      institutionName: known?.institutionName ?? INSTITUTION_NAME,
    }
  }, [services, claims, chosen, busy, problem, keepResumed, installation])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

/** The roles of the token in an institution, and the one in use: the chosen one while it is still held. */
function rolesOf(claims: AccessClaims | null, chosen: InstitutionRole | null) {
  const access = claims ? resolveAccess(claims) : null
  const roles = access?.kind === 'institution' ? access.roles : []
  return { roles, role: chosen && roles.includes(chosen) ? chosen : roles[0] }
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
