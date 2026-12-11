import { useState } from 'react'
import type { InstitutionRole } from '@/auth/roles'

/** The chosen role is a preference of this tab. It only changes what is shown. */
export function useActiveRole(sub: string, roles: InstitutionRole[]) {
  const key = `mp.role.${sub}`
  const [chosen, setChosen] = useState(() => window.sessionStorage.getItem(key))

  // A stored role that the token no longer has is ignored.
  const activeRole = roles.find((role) => role === chosen) ?? roles[0]!

  const setActiveRole = (role: InstitutionRole) => {
    window.sessionStorage.setItem(key, role)
    setChosen(role)
  }

  return [activeRole, setActiveRole] as const
}
