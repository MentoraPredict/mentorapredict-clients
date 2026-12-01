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
}

export const WorkspaceContext = createContext<Workspace | null>(null)

export function useWorkspace() {
  const value = useContext(WorkspaceContext)
  if (!value) throw new Error('useWorkspace must be used inside the application shell.')
  return value
}
