import { Route, Routes } from 'react-router'
import { NotFoundPage } from '@/pages/StatusPages'
import { NewProviderPage } from './NewProviderPage'
import { ProviderPage } from './ProviderPage'
import { ProvidersPage } from './ProvidersPage'

/**
 * "Métodos de acceso", inside "Configuración" (`/settings/access-methods`): the table of methods,
 * one page for every method (`:providerId`) and the same page to add a new one (`new`).
 */
export default function AccessMethodsPage() {
  return (
    <Routes>
      <Route index element={<ProvidersPage />} />
      <Route path="new" element={<NewProviderPage />} />
      <Route path=":providerId" element={<ProviderPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
