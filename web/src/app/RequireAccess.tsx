import type { ReactNode } from 'react'
import { useLocation } from 'react-router'
import { useAuth } from '@/auth/authContext'
import { resolveAccess } from '@/auth/roles'
import type { AppConfig } from '@/config/env'
import {
  AccountWithoutAccessPage,
  LoadingSessionPage,
  OfflineSessionPage,
  SessionExpiredPage,
  SignInErrorPage,
} from '@/pages/SessionPages'
import { SignInPage } from '@/pages/SignInPage'
import { AppShell } from './AppShell'
import { useOnline } from './useOnline'

/**
 * Convenience guard: it only avoids showing what cannot be used. The server always authorizes
 * (DOC-UXD-04, section 4.1). The URL is kept, so signing in returns to the same page. Someone without a
 * session who opens the base address sees `publicStart` (the public page); any other address asks to sign in.
 */
export function RequireAccess({ config, publicStart }: { config: AppConfig; publicStart?: ReactNode }) {
  const { state } = useAuth()
  const location = useLocation()
  const online = useOnline()
  const here = location.pathname + location.search

  switch (state.status) {
    case 'loading':
      return <LoadingSessionPage />
    case 'anonymous':
      if (here === '/' && publicStart) return publicStart
      return <SignInPage returnTo={here} institutionName={config.institutionName} />
    case 'expired':
      return <SessionExpiredPage returnTo={here} />
    case 'error':
      return online ? <SignInErrorPage /> : <OfflineSessionPage />
    case 'authenticated': {
      const { claims } = state.session
      const access = resolveAccess(claims)
      return access.kind === 'institution' ? (
        <AppShell key={claims.sub} claims={claims} roles={access.roles} config={config} />
      ) : (
        <AccountWithoutAccessPage platform={access.kind === 'platform'} />
      )
    }
  }
}
