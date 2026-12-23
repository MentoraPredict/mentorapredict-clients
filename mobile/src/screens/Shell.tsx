import { useRouter, type Href } from 'expo-router'
import type { ReactNode } from 'react'
import { Breadcrumbs, type Crumb } from '@/components/molecules/Breadcrumbs'
import { AppHeader } from '@/components/organisms/AppHeader'
import { BottomBar, type Tab } from '@/components/organisms/BottomBar'
import { Frame } from '@/components/templates/Frame'
import { useSession, useSessionContext } from '@/workspace/SessionContext'

interface ShellProps {
  screenKey: string
  /** The entry of the header or of the bottom bar that this screen belongs to. */
  tab?: Tab | 'notifications'
  /** Levels after the home page. Without them there are no breadcrumbs. */
  trail?: readonly Crumb[]
  /** The side rail of an application. */
  side?: ReactNode
  children: ReactNode
}

/** The header and the bottom bar of every screen with a session, around its content. */
export function Shell({ screenKey, tab, trail, side, children }: ShellProps) {
  const router = useRouter()
  const { chooseRole, signOut, institutionName } = useSessionContext()
  const { role, roles, claims } = useSession()

  // Only the home page stays below another screen, so going back always returns to it.
  const go = (path: string) => () => (tab === 'home' ? router.push(path as Href) : router.replace(path as Href))
  const leave = () => {
    router.dismissTo('/' as Href)
    void signOut()
  }

  const header = (
    <AppHeader
      institution={institutionName}
      person={claims}
      role={role}
      roles={roles}
      onChooseRole={(next) => {
        // Each role has its own applications, so it starts at home.
        router.dismissTo('/' as Href)
        chooseRole(next)
      }}
      notificationsOpen={tab === 'notifications'}
      onNotifications={() => {
        if (tab !== 'notifications') go('/notificaciones')()
      }}
      onAccount={go('/perfil')}
      onSignOut={leave}
    />
  )

  const footer = (
    <BottomBar
      current={tab === 'notifications' ? undefined : tab}
      onHome={() => {
        if (tab !== 'home') router.dismissTo('/' as Href)
      }}
      onSearch={go('/buscar')}
      onAccount={go('/perfil')}
      onAbout={go('/acerca')}
      onHelp={go('/ayuda')}
      onSignOut={leave}
    />
  )

  return (
    <Frame header={header} footer={footer} side={side} screenKey={screenKey}>
      {trail && <Breadcrumbs crumbs={trail} onHome={() => router.dismissTo('/' as Href)} onOpen={(href) => router.replace(href as Href)} />}
      {children}
    </Frame>
  )
}
