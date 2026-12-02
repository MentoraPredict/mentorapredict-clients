import type { AccessClaims } from '@mentorapredict/core/claims'

export interface Session {
  claims: AccessClaims
}

export interface AuthClient {
  signIn(roles: readonly string[]): Promise<Session>
  signOut(): Promise<void>
  getAccessToken(): Promise<string | null>
}
