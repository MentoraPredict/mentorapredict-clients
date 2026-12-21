import type { EmergencyApi } from '@mentorapredict/core/identity/emergency'
import type { LoginMethod, PasswordSignIn } from '@mentorapredict/core/identity/signIn'
import { createContext } from 'react'

/** The way in when no other method works. */
export interface EmergencyAccess {
  api: EmergencyApi
  /** Opens the session of five minutes. False when the token cannot be read. */
  enter: (accessToken: string, expiresAt: string) => boolean
}

/** What the sign-in screen needs from outside the application. */
export interface SignInOptions {
  /** Null when the methods cannot be known: then there is no way to sign in. */
  loadMethods: () => Promise<LoginMethod[] | null>
  /** Null while identity-service has no route for it (MPC-657): the form stays disabled. */
  password: PasswordSignIn | null
  /** True with the invented methods of the development preview. */
  preview?: boolean
  /** True when the page of a provider opens in another program, as in the desktop application. */
  opensOutside?: boolean
  emergency?: EmergencyAccess
}

export const SignInOptionsContext = createContext<SignInOptions>({ loadMethods: () => Promise.resolve(null), password: null })
