import { useState } from 'react'
import type { InstitutionRole } from '@/auth/roles'

const KEY = 'mp.debug'

/**
 * Who may use debug mode. Today it is the administrator of the institution. When identity-service evaluates
 * permissions (MPC-718), this answer comes from a permission and not from the role.
 */
export const canUseDebugMode = (role: InstitutionRole) => role === 'ADM'

const read = () => {
  try {
    return window.localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Debug mode shows what a person normally does not need, such as the identifiers of a record. It is
 * turned on in the user menu, and only by someone who may use it: the choice is remembered, but it has no
 * effect for a role that may not use it.
 */
export function useDebugMode(role: InstitutionRole) {
  const [chosen, setChosen] = useState(read)
  const available = canUseDebugMode(role)
  const setEnabled = (enabled: boolean) => {
    setChosen(enabled)
    try {
      if (enabled) window.localStorage.setItem(KEY, '1')
      else window.localStorage.removeItem(KEY)
    } catch {
      // Private mode: it lasts until the page is closed.
    }
  }
  return { available, enabled: available && chosen, setEnabled }
}
