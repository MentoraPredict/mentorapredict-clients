import { Route, Routes } from 'react-router'
import { lazy } from 'react'
import { NotFoundPage } from '@/pages/StatusPages'
import InstitutionPage from './InstitutionPage'

const ViewsPage = lazy(() => import('./ViewsPage'))
const ViewEditorPage = lazy(() => import('./ViewEditorPage'))
const ServerActionsPage = lazy(() => import('./ServerActionsPage'))
const ServerActionPage = lazy(() => import('./ServerActionPage'))

/** Application "Configuración" of the administrator: the institution, its roles and permissions, the ways to sign in, the views of the screens, the server actions and the access of support. */
export default function SettingsPage() {
  return (
    <Routes>
      <Route index element={<InstitutionPage />} />
      <Route path="views" element={<ViewsPage />} />
      <Route path="views/:viewId" element={<ViewEditorPage />} />
      <Route path="server-actions" element={<ServerActionsPage />} />
      <Route path="server-actions/new" element={<ServerActionPage creating />} />
      <Route path="server-actions/:actionId" element={<ServerActionPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
