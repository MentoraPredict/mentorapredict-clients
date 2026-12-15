import type { ServerAction } from '@mentorapredict/core/orm/serverActions'
import type { SearchConfig } from '@mentorapredict/core/query/tableQuery'
import { Plus } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { useWorkspace } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { DevelopmentNotice } from '@/components/molecules/DevelopmentNotice'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { usePageTitle } from '@/pages/usePageTitle'
import { serverActions, useServerActions } from '@/views/serverActions'
import { ACTIONS_PATH } from './actionsPath'

const HELP =
  'El código Java que el servidor ejecuta para llamar a funciones de otros servicios. Las acciones del sistema salen de los modelos y solo se leen; abra una para ver su código o duplíquela para hacer una propia.'

const mono = (text: string) => <span className="font-mono text-sm break-all">{text}</span>

const COLUMNS: readonly Column<ServerAction>[] = [
  { id: 'name', label: 'Nombre de acción', sort: (row) => row.name, cell: (row) => row.name },
  { id: 'model', label: 'Modelo', sort: (row) => row.model, cell: (row) => (row.model ? mono(row.model) : <span className="text-ink-soft">Ninguno</span>) },
  { id: 'what', label: 'Acción a realizar', cell: () => 'Ejecutar código Java' },
  {
    id: 'source',
    label: 'Origen',
    sort: (row) => row.source,
    cell: (row) => (row.source === 'system' ? <Badge>Del sistema</Badge> : <Badge tone="brand">Personalizada</Badge>),
  },
  { id: 'active', label: 'Estado', sort: (row) => (row.active ? 0 : 1), cell: (row) => (row.active ? 'Activa' : 'Inactiva') },
]

const SEARCH: SearchConfig<ServerAction> = {
  fields: [
    { id: 'name', label: 'Nombre', text: (row) => row.name },
    { id: 'model', label: 'Modelo', text: (row) => row.model },
    { id: 'code', label: 'Código', text: (row) => row.code },
  ],
}

/**
 * The server actions of the application, in one list as "Server Actions" of the technical menu of Odoo: the
 * ones that the system uses (they come from the models) and the ones that a person adds. Each one opens its
 * form (`ServerActionPage`), where its Java is edited.
 */
export default function ServerActionsPage() {
  usePageTitle('Acciones de servidor')
  const { actionsHost } = useWorkspace()
  const { version } = useServerActions()
  // `version` changes with every change of the actions, so the rows are made again.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `version` is what tells that the actions changed.
  const rows = useMemo(() => serverActions.list(), [version])

  return (
    <div className="flex flex-col gap-6">
      <DevelopmentNotice>
        Todavía no hay un servicio que ejecute este código: las acciones propias se guardan solo en este navegador y no se ejecutan en ninguna parte.
      </DevelopmentNotice>
      <DataTable
        title="Acciones de servidor"
        help={HELP}
        searchHost={actionsHost}
        caption="Acciones de servidor"
        columns={COLUMNS}
        rows={rows}
        rowKey={(row) => row.id}
        rowLabel={(row) => row.name}
        rowHref={(row) => `${ACTIONS_PATH}/${encodeURIComponent(row.id)}`}
        search={SEARCH}
        searchPlaceholder="Buscar una acción, un modelo o parte del código…"
        emptyText="Todavía no hay acciones."
        actions={
          <Link to={`${ACTIONS_PATH}/new`} className={buttonStyles('primary')}>
            <Plus className="size-4" aria-hidden="true" />
            Nueva acción
          </Link>
        }
      />
    </div>
  )
}
