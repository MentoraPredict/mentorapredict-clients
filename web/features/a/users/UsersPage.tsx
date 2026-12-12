import { lazy } from 'react'
import { Link, Route, Routes } from 'react-router'
import { Badge } from '@/components/atoms/Badge'
import { Card } from '@/components/atoms/Card'
import { PageHeader } from '@/components/molecules/PageHeader'
import { NotFoundPage } from '@/pages/StatusPages'
import { usePageTitle } from '@/pages/usePageTitle'
import { userPages } from './pages'

const CreateLocalAccountPage = lazy(() => import('../accounts/CreateLocalAccountPage'))
const CreateAccountPage = lazy(() => import('../accounts/CreateAccountPage'))
const RolesPage = lazy(() => import('../roles/RolesPage'))
const UserRolesPage = lazy(() => import('../user-roles/UserRolesPage'))
const RevokeSessionsPage = lazy(() => import('../sessions/RevokeSessionsPage'))
const DirectPermissionsPage = lazy(() => import('../preview/DirectPermissionsPage'))
const SupportApprovalPage = lazy(() => import('../preview/SupportApprovalPage'))
const KeycloakLinksPage = lazy(() => import('../keycloak-links/KeycloakLinksPage'))

function UsersHome() {
  usePageTitle('Usuarios y roles')
  return (
    <>
      <PageHeader title="Usuarios y roles" lead="Cuentas, roles y permisos de la institución." />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {userPages.filter((page) => page.path !== '').map(({ path, icon: Icon, label, description, preview }) => (
          <li key={path}>
            <Link to={`/usuarios/${path}`} className="block h-full rounded-card">
              <Card className="flex h-full flex-col items-start gap-3 p-5 transition-colors hover:border-brand">
                <span className="flex size-11 items-center justify-center rounded-control bg-brand-soft text-brand">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <h2 className="text-lg font-bold">{label}</h2>
                <p className="text-ink-soft">{description}</p>
                {preview && <Badge>Vista preliminar</Badge>}
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Section "Usuarios y roles" of the administrator, with its own sub-routes. */
export default function UsersPage() {
  return (
    <Routes>
      <Route index element={<UsersHome />} />
      <Route path="crear-cuenta" element={<CreateAccountPage />} />
      <Route path="crear-cuenta-local" element={<CreateLocalAccountPage />} />
      <Route path="roles" element={<RolesPage />} />
      <Route path="asignar-roles" element={<UserRolesPage />} />
      <Route path="sesiones" element={<RevokeSessionsPage />} />
      <Route path="permisos" element={<DirectPermissionsPage />} />
      <Route path="soporte" element={<SupportApprovalPage />} />
      <Route path="enlazar-keycloak" element={<KeycloakLinksPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
