import type { LoginMethod, PasswordSignIn } from '@mentorapredict/core/identity/signIn'
import { createContext } from 'react'

/** What the sign-in screen can do besides the redirect to Keycloak. */
export interface SignInOptions {
  /** Null when nothing is asked: the screen offers only Keycloak. */
  loadMethods: (() => Promise<LoginMethod[] | null>) | null
  /** Null while identity-service has no route for it (MPC-657): the form stays disabled. */
  password: PasswordSignIn | null
  /** True with the invented methods of the development preview. */
  preview?: boolean
}

export const SignInOptionsContext = createContext<SignInOptions>({ loadMethods: null, password: null })
