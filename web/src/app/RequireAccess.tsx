import { useLocation } from 'react-router'
import { useAuth } from '@/auth/authContext'
import { resolveAccess } from '@/auth/roles'
import type { AppConfig } from '@/config/env'
import {
  AccountWithoutAccessPage,
  LoadingSessionPage,
  SessionExpiredPage,
  SignInErrorPage,
} from '@/pages/SessionPages'
import { SignInPage } from '@/pages/SignInPage'
import { AppShell } from './AppShell'

/**
 * Convenience guard: it only avoids showing what cannot be used. The server always authorizes
 * (DOC-UXD-04, section 4.1). The URL is kept, so signing in returns to the same page.
 */
export function RequireAccess({ config }: { config: AppConfig }) {
  const { state } = useAuth()
  const location = useLocation()
  const here = location.pathname + location.search

  switch (state.status) {
    case 'loading':
      return <LoadingSessionPage />
    case 'anonymous':
      return <SignInPage returnTo={state.returnTo ?? here} institutionName={config.institutionName} />
    case 'expired':
      return <SessionExpiredPage returnTo={here} />
    case 'error':
      return <SignInErrorPage />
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
