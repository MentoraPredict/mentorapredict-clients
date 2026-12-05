import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AuthClient } from './authClient'
import { AuthContext, type AuthState } from './authContext'

const PUBLIC_RETURN_PATHS = ['/callback', '/sesion-cerrada']

const shouldResume = (client: AuthClient) =>
  !PUBLIC_RETURN_PATHS.includes(window.location.pathname) && client.canResume()

const initialState = (client: AuthClient): AuthState =>
  window.location.pathname === '/callback' || shouldResume(client)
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

  // After a reload the memory is empty: ask the provider again, without showing a screen.
  useEffect(() => {
    if (resumeStarted.current || !shouldResume(client)) return
    resumeStarted.current = true
    const { pathname, search } = window.location
    client.signIn(pathname + search, { silent: true }).catch(() => setState({ status: 'error' }))
  }, [client])

  const signIn = useCallback(
    async (returnTo: string) => {
      try {
        await client.signIn(returnTo)
      } catch {
        setState({ status: 'error' })
      }
    },
    [client],
  )

  const completeSignIn = useCallback(() => {
    // The authorization code works once, and StrictMode runs the effects twice.
    callback.current ??= client.completeSignIn().then(
      (result) => {
        setState(
          result.status === 'signed-in'
            ? { status: 'authenticated', session: result.session }
            : { status: 'anonymous', returnTo: result.returnTo },
        )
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
