import { Link } from 'react-router'
import { roleLabel } from '@/auth/roles'
import { Logo } from '@/components/atoms/Logo'
import { UserMenu, type UserMenuProps } from './UserMenu'

type AppHeaderProps = UserMenuProps & { institutionName: string | null }

/** The institution and the role are always visible (DOC-UXD-02, principle 5). */
export function AppHeader({ institutionName, ...menu }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-t-4 border-b border-t-logo-navy border-b-line bg-sheet">
      <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/" className="shrink-0 rounded-control">
            <Logo compact />
          </Link>
          <div className="min-w-0 border-l border-line pl-3">
            {institutionName && <p className="truncate text-sm font-semibold">{institutionName}</p>}
            {/* On small screens the menu button has no room for the role name. */}
            <p className="truncate text-xs text-ink-soft sm:hidden">{roleLabel(menu.activeRole)}</p>
          </div>
        </div>
        <UserMenu {...menu} />
      </div>
    </header>
  )
}
