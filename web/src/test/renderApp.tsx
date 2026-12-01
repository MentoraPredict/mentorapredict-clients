import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { AppRoutes } from '@/app/AppRoutes'
import { AuthProvider } from '@/auth/AuthProvider'
import type { AppConfig } from '@/config/env'
import { createFakeAuthClient } from './fakeAuthClient'

const defaultConfig: AppConfig = {
  oidc: { issuer: 'http://keycloak.test/realms/mentora', clientId: 'mentora-web' },
  institutionName: 'Unidad Educativa de Prueba',
  activeModules: [],
}

export function renderApp(
  fake: ReturnType<typeof createFakeAuthClient>,
  { path = '/', config = defaultConfig }: { path?: string; config?: AppConfig } = {},
) {
  return render(
    <AuthProvider client={fake.client}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes config={config} />
      </MemoryRouter>
    </AuthProvider>,
  )
}
