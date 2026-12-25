import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { createEmergencyApi } from '@mentorapredict/core/identity/emergency'
import { fetchLoginMethods } from '@mentorapredict/core/identity/signIn'
import { ApiContext } from '@/api/apiContext'
import { createApiClient } from '@/api/client'
import { AppRoutes } from '@/app/AppRoutes'
import { AuthProvider } from '@/auth/AuthProvider'
import { SignInOptionsContext, type SignInOptions } from '@/auth/signInOptions'
import { createWebAuth } from '@/auth/webAuth'
import { basePath } from '@/config/basePath'
import { readConfig } from '@/config/env'
import { createDemo } from '@/dev/demo'
import { previewSignIn } from '@/dev/signInPreview'
import { ConfigErrorPage } from '@/pages/SessionPages'
import { initInstallPrompt } from '@/pwa/install'
import { registerServiceWorker } from '@/pwa/register'
import '@/styles/index.css'

// Captured before React mounts: the browser can offer the install early.
initInstallPrompt()

const config = readConfig(import.meta.env, window.location.hostname)
const { apiBaseUrl } = config
// Vite removes the demo and its invented data from a build.
const demo = import.meta.env.DEV && import.meta.env.VITE_DEMO === 'true' ? createDemo() : null
// Without the API there is no sign-in, and nothing the application can do.
const web = apiBaseUrl !== null ? createWebAuth(apiBaseUrl, undefined, window.mentoraDesktop) : null
const authClient = demo?.auth ?? web?.client ?? null
let localMethodIds = new Set<string>()
const apiClient = demo?.api ?? (authClient && createApiClient(apiBaseUrl!, () => authClient.getAccessToken()))

// Vite removes the preview and its invented methods from a build.
const preview = import.meta.env.DEV ? previewSignIn(window.location.search) : null
const signInOptions: SignInOptions = preview ?? demo?.signInOptions ?? {
  loadMethods: async () => {
    const methods = apiBaseUrl === null ? null : await fetchLoginMethods(apiBaseUrl)
    localMethodIds = new Set(methods?.filter((method) => method.kind === 'LOCAL').map((method) => method.id))
    return methods
  },
  password: web ? (credentials) => localMethodIds.has(credentials.methodId) ? web.password(credentials) : Promise.resolve('unavailable') : null,
  opensOutside: window.mentoraDesktop !== undefined,
  emergency: web ? { api: createEmergencyApi(apiBaseUrl!), enter: web.emergency } : undefined,
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {authClient ? (
      <AuthProvider client={authClient}>
        <ApiContext value={apiClient}>
          <SignInOptionsContext value={signInOptions}>
            <BrowserRouter basename={basePath || '/'}>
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

registerServiceWorker()
