import type { LoginMethod, PasswordSignIn } from '@mentorapredict/core/identity/signIn'

/** Development only: every kind of method, to see the screen. */
export const DEMO_METHODS: LoginMethod[] = [
  { id: 'demo-keycloak', kind: 'KEYCLOAK', name: 'Keycloak' },
  { id: 'demo-google', kind: 'OIDC', name: 'Google' },
  { id: 'demo-microsoft', kind: 'OIDC', name: 'Microsoft' },
  { id: 'demo-local', kind: 'LOCAL', name: 'Cuenta local' },
  { id: 'demo-ad', kind: 'ACTIVE_DIRECTORY', name: 'Active Directory' },
]

/** Invented credentials for viewing the temporary-password flow. Nothing is sent to a server. */
export const demoPasswordSignIn: PasswordSignIn = async ({ methodId, username, password, newPassword }) => {
  if (methodId !== 'demo-local' || username !== 'docente' || password !== 'Temporal123!') return 'rejected'
  return newPassword ? 'signed-in' : 'temporary-password'
}
