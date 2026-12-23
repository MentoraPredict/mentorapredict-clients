import type { InstitutionRole } from '@mentorapredict/core/roles'
import type { LucideProps } from 'lucide-react-native'
import { createElement } from 'react'
import { roleIcon } from '@/theme/roleIcons'

/** The icon of a role. The component comes from a fixed table, so it is not created on each render. */
export function RoleIcon({ of, ...props }: LucideProps & { of: InstitutionRole }) {
  return createElement(roleIcon(of), props)
}
