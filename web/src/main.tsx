import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { fetchLoginMethods } from '@mentorapredict/core/identity/signIn'
import { ApiContext } from '@/api/apiContext'
import { createApiClient } from '@/api/client'
import { AppRoutes } from '@/app/AppRoutes'
import { AuthProvider } from '@/auth/AuthProvider'
import { createOidcAuthClient } from '@/auth/oidcAuthClient'
import { SignInOptionsContext, type SignInOptions } from '@/auth/signInOptions'
import { readConfig } from '@/config/env'
import { previewSignIn } from '@/dev/signInPreview'
import { ConfigErrorPage } from '@/pages/SessionPages'
import '@/styles/index.css'

const config = readConfig(import.meta.env)
const authClient = config.oidc ? createOidcAuthClient(config.oidc) : null
const apiClient = authClient && createApiClient(config.apiBaseUrl, () => authClient.getAccessToken())

// Vite removes the preview and its invented methods from a build.
const preview = import.meta.env.DEV ? previewSignIn(window.location.search) : null
const signInOptions: SignInOptions = preview ?? {
  loadMethods: () => fetchLoginMethods(config.apiBaseUrl),
  password: null, // identity-service has no route for it yet (MPC-657).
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
