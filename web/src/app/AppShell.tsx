import { WifiOff } from 'lucide-react'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '@/auth/authContext'
import type { AccessClaims } from '@/auth/claims'
import type { InstitutionRole } from '@/auth/roles'
import { Skeleton } from '@/components/atoms/Skeleton'
import { Breadcrumbs } from '@/components/molecules/Breadcrumbs'
import { PwaInstallPrompt } from '@/components/molecules/PwaInstallPrompt'
import { ToastProvider } from '@/components/molecules/Toast'
import { AppHeader } from '@/components/organisms/AppHeader'
import { BottomNav } from '@/components/organisms/BottomNav'
import { SideNav } from '@/components/organisms/SideNav'
import { AppShellTemplate } from '@/components/templates/AppShellTemplate'
import type { AppConfig } from '@/config/env'
import { messages } from '@/i18n/es-EC'
import { appPages, currentApp } from '@/navigation/apps'
import { breadcrumbs } from '@/navigation/breadcrumbs'
import { buildNavigation } from '@/navigation/roleNavigation'
import { useActiveRole } from './useActiveRole'
import { useCollapsedNav } from './useCollapsedNav'
import { useDebugMode } from './useDebugMode'
import { useInstallation } from './useInstallation'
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
  const debug = useDebugMode(activeRole)
  const { activeModules, institutionName, loading, reload } = useInstallation(config)
  const navigation = useMemo(() => buildNavigation(activeRole, activeModules), [activeRole, activeModules])

  // The home page only shows the applications. Each application has its own side bar.
  const app = currentApp(pathname, navigation.sections)
  const [collapsed, toggleCollapsed] = useCollapsedNav()
  const help = navigation.sections.find((section) => section.id === 'help')
  const [detail, setDetailCrumb] = useState<string | null>(null)
  const [actionsHost, setActionsHost] = useState<HTMLElement | null>(null)
  const crumbs = breadcrumbs(pathname, navigation.sections, detail)
  // "Mi perfil" opens the person's own sheet in the users application when the role has it; otherwise, the page of the session.
  const profileHref = navigation.sections.some((section) => section.path === 'users') ? `/users/${encodeURIComponent(claims.sub)}` : '/profile'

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
    <WorkspaceContext
      value={{ claims, roles, activeRole, navigation, activeModules, modulesLoading: loading, reloadModules: reload, setDetailCrumb, actionsHost, debug: debug.enabled }}
    >
      <ToastProvider>
        <AppShellTemplate
          mainRef={mainRef}
          header={
            <AppHeader
              institutionName={institutionName}
              {...(app ? { appName: app.label, appIcon: app.icon } : {})}
              person={claims}
              roles={roles}
              activeRole={activeRole}
              onRoleChange={changeRole}
              onSignOut={() => void signOut()}
              profileHref={profileHref}
              {...(debug.available ? { debug: { enabled: debug.enabled, onChange: debug.setEnabled } } : {})}
            />
          }
          banner={
            <>
              <PwaInstallPrompt className="mx-4 mt-4 sm:mx-6" />
              {!online && (
                <p role="status" className="flex items-center gap-2 bg-ink px-4 py-2 text-sm text-white">
                  <WifiOff className="size-4 shrink-0" aria-hidden="true" />
                  {messages.offline}
                </p>
              )}
            </>
          }
          sideNav={app && <SideNav app={app} pages={appPages(app).filter((page) => !page.hidden)} help={help} collapsed={collapsed} onToggle={toggleCollapsed} />}
          bottomNav={app && <BottomNav key={app.id} app={app} pages={appPages(app).filter((page) => !page.hidden)} help={help} />}
        >
          {crumbs.length > 0 && (
            <div className="-mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <Breadcrumbs crumbs={crumbs} />
              {/* The screen puts here its own actions (see PageActions). */}
              <div ref={setActionsHost} className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2" />
            </div>
          )}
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
      </ToastProvider>
    </WorkspaceContext>
  )
}
