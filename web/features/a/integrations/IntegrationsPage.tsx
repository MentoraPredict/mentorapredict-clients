import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import { NotFoundPage } from '@/pages/StatusPages'

const ConnectionsListPage = lazy(() => import('./ConnectionsListPage'))
const NewConnectionPage = lazy(() => import('./NewConnectionPage'))
const ConnectionPage = lazy(() => import('./ConnectionPage'))
const DeliveriesPage = lazy(() => import('./DeliveriesPage'))

/** Section "Integraciones" of the administrator, with its own sub-routes. */
export default function IntegrationsPage() {
  return (
    <Routes>
      <Route index element={<ConnectionsListPage />} />
      <Route path="new" element={<NewConnectionPage />} />
      <Route path="deliveries" element={<DeliveriesPage />} />
      <Route path=":integrationId" element={<ConnectionPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
