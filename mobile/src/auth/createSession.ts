import { createApiClient, type ApiClient } from '@mentorapredict/core/api'
import type { LoginMethod, PasswordSignIn } from '@mentorapredict/core/identity/signIn'
import type { AuthClient } from './authClient'

export interface Services {
  auth: AuthClient | null
  api: ApiClient
  /** Invented sign-in and data, only while developing. */
  demo: { userId: string; methods: LoginMethod[]; password: PasswordSignIn } | null
}

export function createServices(): Services {
  // Metro removes this branch from a production build, and with it everything invented.
  if (__DEV__) {
    const { createDemoAuthClient } = require('@/demo/demoSession') as typeof import('@/demo/demoSession')
    const { createDemoFetch, DEMO_USER } = require('@/demo/demoApi') as typeof import('@/demo/demoApi')
    const { DEMO_METHODS, demoPasswordSignIn } = require('@/demo/demoSignIn') as typeof import('@/demo/demoSignIn')
    const auth = createDemoAuthClient()
    return { auth, api: createApiClient('', () => auth.getAccessToken(), createDemoFetch()), demo: { userId: DEMO_USER, methods: DEMO_METHODS, password: demoPasswordSignIn } }
  }
  // Without the sign-in of MPC-620 a production build cannot call anything.
  return { auth: null, api: createApiClient('', async () => null), demo: null }
}
