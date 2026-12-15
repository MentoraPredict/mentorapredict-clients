import type { SearchConfig } from '@mentorapredict/core/query/tableQuery'
import { Plus } from 'lucide-react'
import { useCallback } from 'react'
import { Link } from 'react-router'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { useWorkspace } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { HiddenTitle } from '@/components/molecules/HiddenTitle'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { usePageTitle } from '@/pages/usePageTitle'
import { listRoles } from '../identity/api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { KIND_TEXTS, roleItems, type RoleItem } from './rolesData'

const SEARCH: SearchConfig<RoleItem> = {
  fields: [{ id: 'name', label: 'Nombre', text: (role) => role.name }],
  filters: [
    { id: 'base', label: 'Base', group: 'Tipo', test: (role) => role.kind === 'base' },
    { id: 'custom', label: 'Personalizados', group: 'Tipo', test: (role) => role.kind === 'custom' },
  ],
  groups: [{ id: 'kind', label: 'Tipo', keys: (role) => [role.kind], valueLabel: (key) => (key === 'base' ? 'Base' : 'Personalizado') }],
}

const COLUMNS: readonly Column<RoleItem>[] = [
  {
    id: 'name',
    label: 'Rol',
    sort: (role) => role.name,
    cell: (role) => <span className="font-semibold">{role.name}</span>,
  },
  {
    id: 'kind',
    label: 'Tipo',
    sort: (role) => role.kind,
    cell: (role) => <Badge tone={role.kind === 'base' ? 'neutral' : 'brand'}>{KIND_TEXTS[role.kind]}</Badge>,
  },
  { id: 'permissions', label: 'Permisos', sort: (role) => role.permissions.length, cell: (role) => role.permissions.length },
]

const HELP =
  'Los roles de la plataforma, que no se pueden cambiar, y los que su institución crea combinando permisos. Abra uno para ver lo que permite.'

/** All the roles in one table: the ones of the platform, which are fixed, and the ones of the institution. */
export default function RolesPage() {
  usePageTitle('Roles')
  const api = useApi()
  const { actionsHost } = useWorkspace()
  const load = useCallback(() => listRoles(api), [api])
  const { result, reload } = useQuery(load)
  const roles = result?.ok ? roleItems(result.data.roles) : []

  return (
    <>
      {(!result || !result.ok) && <HiddenTitle>Roles</HiddenTitle>}
      {!result && <LoadingBlock label="Cargando los roles…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && (
        <DataTable
          title="Roles"
          help={HELP}
          searchHost={actionsHost}
          caption="Roles de la institución"
          columns={COLUMNS}
          rows={roles}
          rowKey={(role) => role.key}
          search={SEARCH}
          searchPlaceholder="Buscar un rol…"
          rowLabel={(role) => role.name}
          rowHref={(role) => `/settings/roles/${role.key}`}
          actions={
            <Link to="/settings/roles/new" className={buttonStyles('primary')}>
              <Plus className="size-4" aria-hidden="true" />
              Nuevo rol
            </Link>
          }
        />
      )}
    </>
  )
}
