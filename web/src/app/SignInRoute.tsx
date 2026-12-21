import { Navigate } from 'react-router'
import { useAuth } from '@/auth/authContext'
import type { AppConfig } from '@/config/env'
import { LoadingSessionPage } from '@/pages/SessionPages'
import { SignInPage } from '@/pages/SignInPage'

/**
 * The address of the sign-in. Someone without a session sees the sign-in; someone who already has one
 * goes on to the start page, so a link to sign in never leaves anybody on a screen they do not need.
 */
export function SignInRoute({ config }: { config: AppConfig }) {
  const { state } = useAuth()
  if (state.status === 'loading') return <LoadingSessionPage />
  if (state.status === 'authenticated') return <Navigate to="/" replace />
  return <SignInPage returnTo="/" institutionName={config.institutionName} />
}
