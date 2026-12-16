import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { appPath } from '@/config/basePath'
import type { AuthClient } from './authClient'
import { AuthContext, type AuthState } from './authContext'

const PUBLIC_RETURN_PATHS = ['/callback', '/signed-out', '/emergency']

const shouldResume = (client: AuthClient) =>
  !PUBLIC_RETURN_PATHS.includes(appPath(window.location.pathname)) && client.canResume()

const initialState = (client: AuthClient): AuthState =>
  appPath(window.location.pathname) === '/callback' || shouldResume(client)
    ? { status: 'loading' }
    : { status: 'anonymous' }

export function AuthProvider({ client, children }: { client: AuthClient; children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() => initialState(client))
  const resumeStarted = useRef(false)
  const callback = useRef<Promise<string> | null>(null)

  useEffect(
    () =>
      client.subscribe({
        onRenewed: (session) => setState({ status: 'authenticated', session }),
        onExpired: () => setState({ status: 'expired' }),
        onSignedOut: () => setState({ status: 'anonymous' }),
      }),
    [client],
  )

  // After a reload the memory is empty: renew with the cookie, without showing a screen.
  useEffect(() => {
    if (resumeStarted.current || !shouldResume(client)) return
    resumeStarted.current = true
    client.resume().catch(() => setState({ status: 'error' }))
  }, [client])

  const signIn = useCallback(
    async (returnTo: string, methodId?: string) => {
      try {
        await client.signIn(returnTo, methodId)
      } catch {
        setState({ status: 'error' })
      }
    },
    [client],
  )

  const completeSignIn = useCallback(() => {
    // The code works once, and StrictMode runs the effects twice.
    callback.current ??= client.completeSignIn().then(
      (result) => {
        setState({ status: 'authenticated', session: result.session })
        return result.returnTo
      },
      () => {
        setState({ status: 'error' })
        return '/'
      },
    )
    return callback.current
  }, [client])

  const signOut = useCallback(async () => {
    try {
      await client.signOut()
    } catch {
      setState({ status: 'error' })
    }
  }, [client])

  const value = useMemo(
    () => ({ state, signIn, completeSignIn, signOut }),
    [state, signIn, completeSignIn, signOut],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
