import { Link } from 'react-router'
import { roleLabel } from '@/auth/roles'
import { Logo } from '@/components/atoms/Logo'
import { RoleCorner } from '@/components/atoms/RoleCorner'
import { roleStyle } from '@/components/atoms/roleStyle'
import { NotificationsLink } from '@/components/molecules/NotificationsLink'
import { UserMenu, type UserMenuProps } from './UserMenu'

type AppHeaderProps = UserMenuProps & { institutionName: string | null }

/** The institution and the role are always visible (DOC-UXD-02, principle 5). */
export function AppHeader({ institutionName, ...menu }: AppHeaderProps) {
  return (
    <header data-role={roleStyle(menu.activeRole).key} className="sticky top-0 z-30 border-y-4 border-role bg-sheet">
      <RoleCorner role={menu.activeRole} />
      {/* The right padding is the width of the corner, so it never covers the menu. */}
      <div className="flex h-14 items-center justify-between gap-3 pr-11.5 pl-4 sm:pr-16 sm:pl-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/" className="shrink-0 rounded-control">
            <Logo compact />
          </Link>
          <div className="min-w-0 border-l border-line pl-3">
            {institutionName && <p className="truncate text-sm font-semibold">{institutionName}</p>}
            {/* On small screens the menu button has no room for the role name. */}
            <p className="truncate text-xs font-semibold text-role sm:hidden">{roleLabel(menu.activeRole)}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <NotificationsLink />
          <UserMenu {...menu} />
        </div>
      </div>
    </header>
  )
}
