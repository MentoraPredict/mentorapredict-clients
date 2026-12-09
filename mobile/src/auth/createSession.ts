import { createApiClient, type ApiClient } from '@mentorapredict/core/api'
import { fetchLoginMethods, type LoginMethod, type PasswordSignIn } from '@mentorapredict/core/identity/signIn'
import { CONFIG, type AppConfig } from '@/config'
import type { AuthClient } from './authClient'
import { createCombinedMobileAuth } from './combinedMobileAuth'
import { createOidcAuthClient } from './oidcAuthClient'
import { createTokenStore } from './tokenStore'

export interface Services {
  /** Null while the server is not configured. */
  auth: AuthClient | null
  api: ApiClient
  /** `GET /v1/login-methods`. Null without a server to ask. */
  loadMethods: (() => Promise<LoginMethod[] | null>) | null
  /** Invented sign-in and data, only while developing. */
  demo: { userId: string; methods: LoginMethod[]; password: PasswordSignIn } | null
}

export function createServices(config: AppConfig = CONFIG): Services {
  // Metro removes this branch from a production build, and with it everything invented.
  if (__DEV__ && config.demo) {
    const { createDemoAuthClient } = require('@/demo/demoSession') as typeof import('@/demo/demoSession')
    const { createDemoFetch, DEMO_USER } = require('@/demo/demoApi') as typeof import('@/demo/demoApi')
    const { DEMO_METHODS, demoPasswordSignIn } = require('@/demo/demoSignIn') as typeof import('@/demo/demoSignIn')
    const auth = createDemoAuthClient()
    const api = createApiClient('', () => auth.getAccessToken(), createDemoFetch())
    return { auth, api, loadMethods: null, demo: { userId: DEMO_USER, methods: DEMO_METHODS, password: demoPasswordSignIn } }
  }
  const { apiBaseUrl, oidc } = config
  // Without both there is nobody to sign in with, or nothing to call: nothing is sent.
  if (!apiBaseUrl || !oidc) return { auth: null, api: createApiClient('', async () => null), loadMethods: null, demo: null }
  const auth = createCombinedMobileAuth(createOidcAuthClient(oidc, createTokenStore()), apiBaseUrl, createTokenStore('mentorapredict.local-refresh-token'))
  return {
    auth,
    api: createApiClient(apiBaseUrl, () => auth.getAccessToken()),
    loadMethods: () => fetchLoginMethods(apiBaseUrl),
    demo: null,
  }
}
