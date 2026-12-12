import { roleLabel, type InstitutionRole } from '@/auth/roles'
import { roleStyle } from './roleStyle'

/** The name of a role with its icon and colour: the colour is never the only cue (WCAG 1.4.1). */
interface RoleLabelProps {
  role: InstitutionRole
  prefix?: string
  /** One line only, for places without room. By default a long name wraps. */
  truncate?: boolean
  className?: string
}

export function RoleLabel({ role, prefix, truncate = false, className = '' }: RoleLabelProps) {
  const { key, icon: Icon } = roleStyle(role)
  return (
    <span
      data-role={key}
      className={`inline-flex min-w-0 items-center gap-2 rounded-full bg-role-soft px-3 py-1 text-sm font-semibold text-role ${className}`}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span className={truncate ? 'truncate' : ''}>
        {prefix && `${prefix}: `}
        {roleLabel(role)}
      </span>
    </span>
  )
}
