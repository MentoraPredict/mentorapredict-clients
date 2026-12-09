import { createContext, useContext } from 'react'
import type { Session } from './authClient'

export type AuthState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; session: Session }
  | { status: 'expired' }
  | { status: 'error' }

export interface AuthContextValue {
  state: AuthState
  signIn(returnTo: string, methodId?: string): Promise<void>
  /** Returns the path to open after the callback. */
  completeSignIn(): Promise<string>
  signOut(): Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider.')
  return value
}
