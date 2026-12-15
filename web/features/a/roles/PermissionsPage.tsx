import { PERMISSIONS } from '@mentorapredict/core/identity/permissionCatalogue'
import { useWorkspace } from '@/app/workspaceContext'
import { DataTable } from '@/components/organisms/DataTable'
import { usePageTitle } from '@/pages/usePageTitle'
import { PERMISSION_COLUMNS, PERMISSION_SEARCH } from './permissionTable'
import { cataloguePermissionRows } from './rolesData'

const HELP =
  'Todo lo que se puede permitir en la plataforma, por servicio y recurso. Cada permiso es una acción sobre un recurso, por ejemplo «Consultar» las cuentas.'

const ROWS = cataloguePermissionRows(PERMISSIONS.map((permission) => permission.code))

/** The catalogue of permissions (v2) in one table, with the same layout as the other lists. It needs no server. */
export default function PermissionsPage() {
  usePageTitle('Permisos')
  const { actionsHost } = useWorkspace()
  return (
    <DataTable
      title="Permisos"
      help={HELP}
      searchHost={actionsHost}
      caption="Permisos de la plataforma"
      columns={PERMISSION_COLUMNS}
      rows={ROWS}
      rowKey={(row) => row.id}
      search={PERMISSION_SEARCH}
      searchPlaceholder="Buscar un recurso o un permiso…"
      pageSize={200}
    />
  )
}
