import { Route, Routes } from 'react-router'
import { lazy } from 'react'
import { NotFoundPage } from '@/pages/StatusPages'
import AccessMethodsPage from '../access-methods/AccessMethodsPage'
import InstitutionPage from './InstitutionPage'
import PeriodsPage from './PeriodsPage'

const RolesPage = lazy(() => import('../roles/RolesPage'))
const NewRolePage = lazy(() => import('../roles/NewRolePage'))
const RoleDetailPage = lazy(() => import('../roles/RoleDetailPage'))
const PermissionsPage = lazy(() => import('../roles/PermissionsPage'))
const SupportApprovalPage = lazy(() => import('../preview/SupportApprovalPage'))
const ViewsPage = lazy(() => import('./ViewsPage'))
const ViewEditorPage = lazy(() => import('./ViewEditorPage'))
const ServerActionsPage = lazy(() => import('./ServerActionsPage'))
const ServerActionPage = lazy(() => import('./ServerActionPage'))

/** Application "Configuración" of the administrator: the institution, its roles and permissions, the ways to sign in, the views of the screens, the server actions and the access of support. */
export default function SettingsPage() {
  return (
    <Routes>
      <Route index element={<InstitutionPage />} />
      <Route path="periods" element={<PeriodsPage />} />
      <Route path="roles" element={<RolesPage />} />
      <Route path="roles/new" element={<NewRolePage />} />
      <Route path="roles/:roleId" element={<RoleDetailPage />} />
      <Route path="permissions" element={<PermissionsPage />} />
      <Route path="access-methods/*" element={<AccessMethodsPage />} />
      <Route path="views" element={<ViewsPage />} />
      <Route path="views/:viewId" element={<ViewEditorPage />} />
      <Route path="server-actions" element={<ServerActionsPage />} />
      <Route path="server-actions/new" element={<ServerActionPage creating />} />
      <Route path="server-actions/:actionId" element={<ServerActionPage />} />
      <Route path="support" element={<SupportApprovalPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
