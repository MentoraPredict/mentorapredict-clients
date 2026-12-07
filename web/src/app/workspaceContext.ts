import { createContext, useContext } from 'react'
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
}

export const WorkspaceContext = createContext<Workspace | null>(null)

export function useWorkspace() {
  const value = useContext(WorkspaceContext)
  if (!value) throw new Error('useWorkspace must be used inside the application shell.')
  return value
}
