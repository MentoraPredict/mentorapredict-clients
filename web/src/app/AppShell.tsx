import { WifiOff } from 'lucide-react'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '@/auth/authContext'
import type { AccessClaims } from '@/auth/claims'
import type { InstitutionRole } from '@/auth/roles'
import { Skeleton } from '@/components/atoms/Skeleton'
import { AppHeader } from '@/components/organisms/AppHeader'
import { BottomNav } from '@/components/organisms/BottomNav'
import { SideNav } from '@/components/organisms/SideNav'
import { AppShellTemplate } from '@/components/templates/AppShellTemplate'
import type { AppConfig } from '@/config/env'
import { messages } from '@/i18n/es-EC'
import { buildNavigation } from '@/navigation/roleNavigation'
import { useActiveRole } from './useActiveRole'
import { useOnline } from './useOnline'
import { WorkspaceContext } from './workspaceContext'

interface AppShellProps {
  claims: AccessClaims
  roles: InstitutionRole[]
  config: AppConfig
}

export function AppShell({ claims, roles, config }: AppShellProps) {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const online = useOnline()
  const [activeRole, setActiveRole] = useActiveRole(claims.sub, roles)
  const navigation = useMemo(
    () => buildNavigation(activeRole, config.activeModules),
    [activeRole, config.activeModules],
  )

  // After a navigation the focus goes to the content, not to a link that may be gone.
  const mainRef = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    mainRef.current?.focus()
  }, [pathname])

  const changeRole = (role: InstitutionRole) => {
    setActiveRole(role)
    void navigate('/')
  }

  return (
    <WorkspaceContext value={{ claims, roles, activeRole, navigation }}>
      <AppShellTemplate
        mainRef={mainRef}
        header={
          <AppHeader
            institutionName={config.institutionName}
            roles={roles}
            activeRole={activeRole}
            onRoleChange={changeRole}
            onSignOut={() => void signOut()}
          />
        }
        banner={
          !online && (
            <p role="status" className="flex items-center gap-2 bg-ink px-4 py-2 text-sm text-white">
              <WifiOff className="size-4 shrink-0" aria-hidden="true" />
              {messages.offline}
            </p>
          )
        }
        sideNav={<SideNav sections={navigation.sections} />}
        bottomNav={<BottomNav sections={navigation.mobile} more={navigation.more} />}
      >
        <Suspense
          fallback={
            <div role="status" aria-label={messages.loading.page} className="flex flex-col gap-4">
              <Skeleton className="h-10 w-1/2" />
              <Skeleton className="h-40 w-full" />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </AppShellTemplate>
    </WorkspaceContext>
  )
}
