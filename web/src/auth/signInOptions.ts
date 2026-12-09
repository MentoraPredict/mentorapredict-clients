import type { LoginMethod, PasswordSignIn } from '@mentorapredict/core/identity/signIn'
import { createContext } from 'react'

/** What the sign-in screen needs from outside the application. */
export interface SignInOptions {
  /** Null when the methods cannot be known: then there is no way to sign in. */
  loadMethods: () => Promise<LoginMethod[] | null>
  /** Null while identity-service has no route for it (MPC-657): the form stays disabled. */
  password: PasswordSignIn | null
  /** True with the invented methods of the development preview. */
  preview?: boolean
}

export const SignInOptionsContext = createContext<SignInOptions>({ loadMethods: () => Promise.resolve(null), password: null })
