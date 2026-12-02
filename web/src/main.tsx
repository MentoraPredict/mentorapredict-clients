import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { AppRoutes } from '@/app/AppRoutes'
import { AuthProvider } from '@/auth/AuthProvider'
import { createOidcAuthClient } from '@/auth/oidcAuthClient'
import { readConfig } from '@/config/env'
import { ConfigErrorPage } from '@/pages/SessionPages'
import '@/styles/index.css'

const config = readConfig(import.meta.env)
const authClient = config.oidc ? createOidcAuthClient(config.oidc) : null

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {authClient ? (
      <AuthProvider client={authClient}>
        <BrowserRouter>
          <AppRoutes config={config} />
        </BrowserRouter>
      </AuthProvider>
    ) : (
      <ConfigErrorPage />
    )}
  </StrictMode>,
)
