import type { AccessClaims } from './claims'

export interface Session {
  claims: AccessClaims
}

export interface SignInResult {
  session: Session
  returnTo: string
}

export interface SessionListener {
  onRenewed(session: Session): void
  onExpired(): void
  onSignedOut?(): void
}

/** Port of the sign-in. The tests replace it with a fake. */
export interface AuthClient {
  /** True when this browser had a session, so it is worth trying to resume it. */
  canResume(): boolean
  /** After a reload. The listener hears whether the session is still there. */
  resume(): Promise<void>
  /** With a method, a full page redirect to its provider. Without one, the sign-in screen. */
  signIn(returnTo: string, methodId?: string): Promise<void>
  /** Back from the provider: exchanges the code for a session. */
  completeSignIn(): Promise<SignInResult>
  signOut(): Promise<void>
  /** Token for the calls to the API. Null without a valid session. */
  getAccessToken(): Promise<string | null>
  subscribe(listener: SessionListener): () => void
}
