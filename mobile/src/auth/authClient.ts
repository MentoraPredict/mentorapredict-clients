import type { PasswordCredentials, PasswordSignInOutcome } from '@mentorapredict/core/identity/signIn'
import type { AccessClaims } from '@mentorapredict/core/claims'

export interface Session {
  claims: AccessClaims
}

export type SignInResult =
  | { status: 'signed-in'; session: Session }
  /** The person closed the window of the browser. */
  | { status: 'cancelled' }
  /** The provider answered, and did not sign in. */
  | { status: 'failed' }
  /** The provider did not answer. */
  | { status: 'unavailable' }

export type ResumeResult =
  | { status: 'signed-in'; session: Session }
  /** There is no session kept on the phone, or the provider no longer accepts it. */
  | { status: 'none' }
  /** The session is kept, but the provider did not answer. */
  | { status: 'unavailable' }

export type PasswordResult = { status: 'signed-in'; session: Session } | { status: Exclude<PasswordSignInOutcome, 'signed-in'> }

export interface SignInChoice {
  /** The method of `GET /v1/login-methods` whose provider opens in the browser. */
  methodId?: string
  /** Only for the test sign-in: a real token brings its own. */
  roles?: readonly string[]
}

export interface AuthClient {
  onExpired?(listener: () => void): () => void
  passwordSignIn?(credentials: PasswordCredentials): Promise<PasswordResult>
  signIn(choice?: SignInChoice): Promise<SignInResult>
  /** Recovers the session kept from the last time the application was open. */
  resume(): Promise<ResumeResult>
  signOut(): Promise<void>
  /** Null without a session. Rejects when the token cannot be renewed because nothing answers. */
  getAccessToken(): Promise<string | null>
}
