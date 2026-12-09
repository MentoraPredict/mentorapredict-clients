import { Route, Routes } from 'react-router'
import { NotFoundPage } from '@/pages/StatusPages'
import { KeycloakConnectionPage } from './KeycloakConnectionPage'
import { ProvidersPage } from './ProvidersPage'

/** Section "Métodos de acceso" of the administrator, with its own sub-routes. */
export default function AccessMethodsPage() {
  return (
    <Routes>
      <Route index element={<ProvidersPage />} />
      <Route path="conexion-keycloak" element={<KeycloakConnectionPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
