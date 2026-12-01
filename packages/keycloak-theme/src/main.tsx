import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './theme.css'
import { KcPage } from './kc.gen'

// In development there is no Keycloak, so a page is mocked: /?page=login-reset-password.ftl
async function mockContext() {
  const { getKcContextMock } = await import('./login/mock')
  const pageId = (new URLSearchParams(window.location.search).get('page') ?? 'login.ftl') as 'login.ftl'
  const withProviders = pageId === 'login.ftl'
  window.kcContext = getKcContextMock({
    pageId,
    overrides: withProviders
      ? {
          social: {
            providers: [
              { alias: 'microsoft', displayName: 'Microsoft', loginUrl: '#', providerId: 'microsoft' },
              { alias: 'google', displayName: 'Google', loginUrl: '#', providerId: 'google' },
            ],
          },
        }
      : {},
  })
}

if (import.meta.env.DEV && !window.kcContext) await mockContext()

const root = document.getElementById('root')
if (root) {
  createRoot(root).render(
    <StrictMode>
      {window.kcContext ? <KcPage kcContext={window.kcContext} /> : <p>No Keycloak context.</p>}
    </StrictMode>,
  )
}
