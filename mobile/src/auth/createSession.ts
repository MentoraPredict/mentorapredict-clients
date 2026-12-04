import { createApiClient, type ApiClient } from '@mentorapredict/core/api'
import type { LoginMethod, PasswordSignIn } from '@mentorapredict/core/identity/signIn'
import { CONFIG, type AppConfig } from '@/config'
import type { AuthClient } from './authClient'
import { createOidcAuthClient } from './oidcAuthClient'
import { createTokenStore } from './tokenStore'

export interface Services {
  /** Null while the sign-in is not configured. */
  auth: AuthClient | null
  api: ApiClient
  /** Invented sign-in and data, only while developing. */
  demo: { userId: string; methods: LoginMethod[]; password: PasswordSignIn } | null
}

export function createServices(config: AppConfig = CONFIG): Services {
  // Metro removes this branch from a production build, and with it everything invented.
  if (__DEV__ && !config.oidc) {
    const { createDemoAuthClient } = require('@/demo/demoSession') as typeof import('@/demo/demoSession')
    const { createDemoFetch, DEMO_USER } = require('@/demo/demoApi') as typeof import('@/demo/demoApi')
    const { DEMO_METHODS, demoPasswordSignIn } = require('@/demo/demoSignIn') as typeof import('@/demo/demoSignIn')
    const auth = createDemoAuthClient()
    return { auth, api: createApiClient('', () => auth.getAccessToken(), createDemoFetch()), demo: { userId: DEMO_USER, methods: DEMO_METHODS, password: demoPasswordSignIn } }
  }
  const auth = config.oidc ? createOidcAuthClient(config.oidc, createTokenStore()) : null
  return { auth, api: createApiClient('', async () => (await auth?.getAccessToken()) ?? null), demo: null }
}
