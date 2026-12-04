import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ApiContext } from '@/api/apiContext'
import type { ApiClient } from '@/api/client'
import { AppRoutes } from '@/app/AppRoutes'
import { AuthProvider } from '@/auth/AuthProvider'
import { SignInOptionsContext, type SignInOptions } from '@/auth/signInOptions'
import type { AppConfig } from '@/config/env'
import { createFakeApi } from './fakeApi'
import { createFakeAuthClient } from './fakeAuthClient'

const defaultConfig: AppConfig = {
  oidc: { issuer: 'http://keycloak.test/realms/mentora', clientId: 'mentora-web' },
  institutionName: 'Unidad Educativa de Prueba',
  activeModules: [],
  apiBaseUrl: '/api',
}

export function renderApp(
  fake: ReturnType<typeof createFakeAuthClient>,
  {
    path = '/',
    config = defaultConfig,
    api = createFakeApi().api,
    signInOptions = { loadMethods: null, password: null },
  }: { path?: string; config?: AppConfig; api?: ApiClient; signInOptions?: SignInOptions } = {},
) {
  return render(
    <AuthProvider client={fake.client}>
      <ApiContext value={api}>
        <SignInOptionsContext value={signInOptions}>
          <MemoryRouter initialEntries={[path]}>
            <AppRoutes config={config} />
          </MemoryRouter>
        </SignInOptionsContext>
      </ApiContext>
    </AuthProvider>,
  )
}
