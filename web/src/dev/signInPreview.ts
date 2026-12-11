import type { LoginMethod } from '@mentorapredict/core/identity/signIn'
import type { SignInOptions } from '@/auth/signInOptions'

/** Development only: invented methods to see the sign-in screen. Nothing is sent to a server. */
const EXAMPLES: Record<string, LoginMethod> = {
  keycloak: { id: 'preview-keycloak', kind: 'KEYCLOAK', name: 'Keycloak' },
  google: { id: 'preview-google', kind: 'OIDC', name: 'Google' },
  microsoft: { id: 'preview-microsoft', kind: 'OIDC', name: 'Microsoft' },
  local: { id: 'preview-local', kind: 'LOCAL', name: 'Cuenta local' },
  ad: { id: 'preview-ad', kind: 'ACTIVE_DIRECTORY', name: 'Active Directory' },
}

/** `?metodos=google,local,ad` shows those methods, in that order. Null without the parameter. */
export function previewSignIn(search: string): SignInOptions | null {
  const asked = new URLSearchParams(search).get('metodos')
  if (asked === null) return null
  const methods = asked.split(',').flatMap((key) => EXAMPLES[key.trim().toLowerCase()] ?? [])
  return {
    loadMethods: () => Promise.resolve(methods.length > 0 ? methods : [EXAMPLES.keycloak!]),
    password: () => Promise.resolve('rejected'),
    preview: true,
  }
}
