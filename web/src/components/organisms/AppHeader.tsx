import { ChevronLeft, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { roleLabel } from '@/auth/roles'
import { Logo } from '@/components/atoms/Logo'
import { RoleCorner } from '@/components/atoms/RoleCorner'
import { roleStyle } from '@/components/atoms/roleStyle'
import { NotificationsLink } from '@/components/molecules/NotificationsLink'
import { messages } from '@/i18n/es-EC'
import { UserMenu, type UserMenuProps } from './UserMenu'

type AppHeaderProps = UserMenuProps & {
  institutionName: string | null
  /** The application that is open. On the home page there is none. */
  appName?: string
  /** The icon of that application. */
  appIcon?: LucideIcon
}

/**
 * On the home page the header shows the project and the institution. Inside an application it shows
 * a single button with the icon and the name of the application, which goes back to the applications.
 * When the pointer or the focus is on the button, the icon becomes an arrow to say so.
 */
export function AppHeader({ institutionName, appName, appIcon: AppIcon, ...menu }: AppHeaderProps) {
  const role = <p className="truncate text-xs font-semibold text-role sm:hidden">{roleLabel(menu.activeRole)}</p>
  return (
    <header data-role={roleStyle(menu.activeRole).key} className="sticky top-0 z-30 border-y-4 border-role bg-sheet">
      <RoleCorner role={menu.activeRole} />
      {/* The right padding is the width of the corner, so it never covers the menu. */}
      <div className="flex h-14 items-center justify-between gap-3 pr-11.5 pl-4 sm:pr-16 sm:pl-6">
        {appName ? (
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/" className="group flex min-h-11 min-w-0 items-center gap-2 rounded-control px-2 font-semibold hover:bg-canvas">
              {AppIcon && <AppIcon className="size-5 shrink-0 text-brand group-hover:hidden group-focus-visible:hidden" aria-hidden="true" />}
              <ChevronLeft
                className={`size-5 shrink-0 text-brand group-hover:block group-focus-visible:block ${AppIcon ? 'hidden' : ''}`}
                aria-hidden="true"
              />
              <span className="truncate">{appName}</span>
              <span className="sr-only">, {messages.nav.backToApps}</span>
            </Link>
            {/* On small screens the menu button has no room for the role name. */}
            <div className="min-w-0 border-l border-line pl-3 sm:hidden">{role}</div>
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/" className="shrink-0 rounded-control">
              <Logo compact />
            </Link>
            <div className="min-w-0 border-l border-line pl-3">
              {institutionName && <p className="truncate text-sm font-semibold">{institutionName}</p>}
              {role}
            </div>
          </div>
        )}
        <div className="flex shrink-0 items-center gap-1">
          <NotificationsLink />
          <UserMenu {...menu} />
        </div>
      </div>
    </header>
  )
}
