import type { AccessClaims } from './claims'

export interface Session {
  claims: AccessClaims
}

export type SignInResult =
  | { status: 'signed-in'; session: Session; returnTo: string }
  /** A silent attempt found no session at the identity provider. */
  | { status: 'login-required'; returnTo: string }

export interface SessionListener {
  onRenewed(session: Session): void
  onExpired(): void
  onSignedOut?(): void
}

/** Port of the identity provider. The tests replace it with a fake. */
export interface AuthClient {
  /** True when this tab had a session, so it is worth trying to resume it. */
  canResume(): boolean
  /** Full page redirect. With `silent`, the provider answers without showing a screen. */
  signIn(returnTo: string, options?: { silent?: boolean }): Promise<void>
  completeSignIn(): Promise<SignInResult>
  signOut(): Promise<void>
  /** Token for the calls to the API. Null without a valid session. */
  getAccessToken(): Promise<string | null>
  subscribe(listener: SessionListener): () => void
}
