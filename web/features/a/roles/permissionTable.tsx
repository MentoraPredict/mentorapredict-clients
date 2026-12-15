import type { SearchConfig } from '@mentorapredict/core/query/tableQuery'
import { Badge } from '@/components/atoms/Badge'
import type { Column } from '@/components/organisms/DataTable'
import type { PermissionRow } from './rolesData'

/** What the tables of permissions let the person look for and group by. */
export const PERMISSION_SEARCH: SearchConfig<PermissionRow> = {
  fields: [
    { id: 'resource', label: 'Recurso', text: (row) => row.resource },
    { id: 'service', label: 'Servicio', text: (row) => row.service },
    { id: 'action', label: 'Permiso', text: (row) => row.actions.join(' ') },
  ],
  groups: [{ id: 'service', label: 'Servicio', keys: (row) => [row.service] }],
}

/** Service, resource and what can be done with it. The same table lists one role and the whole catalogue. */
export const PERMISSION_COLUMNS: readonly Column<PermissionRow>[] = [
  { id: 'service', label: 'Servicio', sort: (row) => row.service, cell: (row) => row.service },
  { id: 'resource', label: 'Recurso', sort: (row) => row.resource, cell: (row) => <span className="font-semibold">{row.resource}</span> },
  {
    id: 'actions',
    label: 'Permisos',
    cell: (row) => (
      <ul aria-label={`Permisos sobre ${row.resource}`} className="flex flex-wrap gap-1.5">
        {row.actions.map((action) => (
          <li key={action}>
            <Badge tone="brand">{action}</Badge>
          </li>
        ))}
      </ul>
    ),
  },
]
