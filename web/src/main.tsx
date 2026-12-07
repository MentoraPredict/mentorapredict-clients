import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { fetchLoginMethods } from '@mentorapredict/core/identity/signIn'
import { ApiContext } from '@/api/apiContext'
import { createApiClient } from '@/api/client'
import { AppRoutes } from '@/app/AppRoutes'
import { AuthProvider } from '@/auth/AuthProvider'
import { createCombinedWebAuth } from '@/auth/combinedWebAuth'
import { createOidcAuthClient } from '@/auth/oidcAuthClient'
import { SignInOptionsContext, type SignInOptions } from '@/auth/signInOptions'
import { readConfig } from '@/config/env'
import { createDemo } from '@/dev/demo'
import { previewSignIn } from '@/dev/signInPreview'
import { ConfigErrorPage } from '@/pages/SessionPages'
import '@/styles/index.css'

const config = readConfig(import.meta.env, window.location.hostname)
const { apiBaseUrl } = config
// Vite removes the demo and its invented data from a build.
const demo = import.meta.env.DEV && import.meta.env.VITE_DEMO === 'true' ? createDemo() : null
// Without the sign-in or without the API there is nothing the application can do.
const combined = config.oidc && apiBaseUrl !== null ? createCombinedWebAuth(createOidcAuthClient(config.oidc), apiBaseUrl) : null
const authClient = demo?.auth ?? combined?.client ?? null
let localMethodIds = new Set<string>()
const apiClient = demo?.api ?? (authClient && createApiClient(apiBaseUrl!, () => authClient.getAccessToken()))

// Vite removes the preview and its invented methods from a build.
const preview = import.meta.env.DEV ? previewSignIn(window.location.search) : null
const signInOptions: SignInOptions = preview ?? {
  loadMethods: apiBaseUrl === null ? null : async () => {
    const methods = await fetchLoginMethods(apiBaseUrl)
    localMethodIds = new Set(methods?.filter((method) => method.kind === 'LOCAL').map((method) => method.id))
    return methods
  },
  password: combined ? (credentials) => localMethodIds.has(credentials.methodId) ? combined.password(credentials) : Promise.resolve('unavailable') : null,
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {authClient ? (
      <AuthProvider client={authClient}>
        <ApiContext value={apiClient}>
          <SignInOptionsContext value={signInOptions}>
            <BrowserRouter>
              <AppRoutes config={config} />
            </BrowserRouter>
          </SignInOptionsContext>
        </ApiContext>
      </AuthProvider>
    ) : (
      <ConfigErrorPage />
    )}
  </StrictMode>,
)
