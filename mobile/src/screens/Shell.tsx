import { useRouter, type Href } from 'expo-router'
import type { ReactNode } from 'react'
import { AppHeader } from '@/components/organisms/AppHeader'
import { Frame } from '@/components/templates/Frame'
import { INSTITUTION_NAME } from '@/config'
import { useSession, useSessionContext } from '@/workspace/SessionContext'

/** The header of every screen with a session, around its content. */
export function Shell({ screenKey, footer, children }: { screenKey: string; footer?: ReactNode; children: ReactNode }) {
  const router = useRouter()
  const { chooseRole, signOut } = useSessionContext()
  const { role, roles } = useSession()

  const header = (
    <AppHeader
      institution={INSTITUTION_NAME}
      role={role}
      roles={roles}
      onChooseRole={(next) => {
        // Each role has its own applications, so it starts at home.
        router.dismissTo('/' as Href)
        chooseRole(next)
      }}
      onAccount={() => router.navigate('/perfil' as Href)}
      onSignOut={() => {
        router.dismissTo('/' as Href)
        void signOut()
      }}
    />
  )

  return (
    <Frame header={header} footer={footer} screenKey={screenKey}>
      {children}
    </Frame>
  )
}
