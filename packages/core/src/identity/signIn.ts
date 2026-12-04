import type { components } from './contract'

/** `LOCAL`, the accounts with a password of the platform, is proposed in MPC-657: the contract does not have it yet. */
export type LoginMethodKind = components['schemas']['AccessProviderKind'] | 'LOCAL'

export interface LoginMethod {
  id: string
  kind: LoginMethodKind
  name: string
}

export interface PasswordCredentials {
  methodId: string
  username: string
  password: string
}

export type PasswordSignInOutcome =
  | 'signed-in'
  /** Wrong user or password, or a blocked account: the screen never says which. */
  | 'rejected'
  | 'unavailable'

/**
 * Sends a user name and a password to identity-service. There is no route for it yet (MPC-657).
 * An implementation uses HTTPS and the body of the request, never the address, and keeps neither.
 */
export type PasswordSignIn = (credentials: PasswordCredentials) => Promise<PasswordSignInOutcome>

/** These kinds are typed in the form of the application. The others open the page of the provider. */
const PASSWORD_KINDS: readonly LoginMethodKind[] = ['LOCAL', 'ACTIVE_DIRECTORY']
const KINDS: readonly string[] = [...PASSWORD_KINDS, 'KEYCLOAK', 'OIDC', 'SAML']

export const usesPassword = (method: LoginMethod) => PASSWORD_KINDS.includes(method.kind)

export interface SignInPlan {
  /** One button each, in the order of the server. */
  redirects: LoginMethod[]
  /** One form for all of them, with a choice when there is more than one. */
  passwords: LoginMethod[]
  /** The group of the first method of the server goes first. */
  passwordFirst: boolean
}

export function planSignIn(methods: readonly LoginMethod[]): SignInPlan {
  const first = methods[0]
  return {
    redirects: methods.filter((method) => !usesPassword(method)),
    passwords: methods.filter(usesPassword),
    passwordFirst: first !== undefined && usesPassword(first),
  }
}

function isLoginMethod(value: unknown): value is LoginMethod {
  if (typeof value !== 'object' || value === null) return false
  const { id, kind, name } = value as Record<string, unknown>
  return typeof id === 'string' && typeof name === 'string' && typeof kind === 'string' && KINDS.includes(kind)
}

const TIMEOUT_MS = 10_000

/**
 * Methods that the sign-in screen offers. The route is public, so it goes without a token, and names
 * no institution: the installation serves one and the server knows which (MPC-660). Null when the
 * methods cannot be known. A kind that this version does not know is left out.
 */
export async function fetchLoginMethods(
  baseUrl: string,
  fetcher: typeof fetch = (input, init) => fetch(input, init),
): Promise<LoginMethod[] | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetcher(`${baseUrl}/v1/login-methods`, {
      headers: { Accept: 'application/json' },
      credentials: 'omit',
      signal: controller.signal,
    })
    if (!response.ok) return null
    const body = (await response.json()) as { methods?: unknown } | null
    if (!Array.isArray(body?.methods)) return null
    const methods = body.methods.filter(isLoginMethod)
    return methods.length > 0 ? methods : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}
