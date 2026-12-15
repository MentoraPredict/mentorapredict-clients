import { createContext, useContext, useEffect } from 'react'
import type { AccessClaims } from '@/auth/claims'
import type { InstitutionRole } from '@/auth/roles'
import type { Navigation } from '@/navigation/roleNavigation'

/** What the screens need to know about the signed-in person. */
export interface Workspace {
  claims: AccessClaims
  roles: InstitutionRole[]
  activeRole: InstitutionRole
  navigation: Navigation
  activeModules: readonly string[]
  /** The modules are not known yet. */
  modulesLoading: boolean
  /** After a change of the modules or of the institution. */
  reloadModules: () => void
  /** The last level of the breadcrumbs, when a screen shows one thing with its own name. */
  setDetailCrumb: (label: string | null) => void
  /** Where `PageActions` puts the buttons of a screen: in front of the breadcrumbs. */
  actionsHost: HTMLElement | null
  /** Debug mode is on (see `useDebugMode`): the screens show what a person normally does not need. */
  debug: boolean
}

export const WorkspaceContext = createContext<Workspace | null>(null)

export function useWorkspace() {
  const value = useContext(WorkspaceContext)
  if (!value) throw new Error('useWorkspace must be used inside the application shell.')
  return value
}

/** Names the current page in the breadcrumbs while the screen is open. */
export function useDetailCrumb(label: string | undefined) {
  const { setDetailCrumb } = useWorkspace()
  useEffect(() => {
    setDetailCrumb(label ?? null)
    return () => setDetailCrumb(null)
  }, [label, setDetailCrumb])
}
