import type { SearchConfig } from '@mentorapredict/core/query/tableQuery'
import { useMemo } from 'react'
import { useWorkspace } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { DevelopmentNotice } from '@/components/molecules/DevelopmentNotice'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { usePageTitle } from '@/pages/usePageTitle'
import { useViewRegistry } from '@/views/ViewsContext'
import { viewRows, type ViewRow } from './viewsData'

const HELP =
  'Las pantallas que se dibujan desde una vista: qué campos, columnas y pestañas tienen. Abra una para cambiarla; la vista original no se toca, sus cambios se guardan aparte y se pueden quitar.'

const mono = (text: string) => <span className="font-mono text-sm break-all">{text}</span>

const COLUMNS: readonly Column<ViewRow>[] = [
  { id: 'id', label: 'Vista', sort: (row) => row.id, cell: (row) => mono(row.id) },
  { id: 'kind', label: 'Tipo', sort: (row) => row.kind, cell: (row) => row.kind },
  { id: 'model', label: 'Modelo', sort: (row) => row.model, cell: (row) => mono(row.model) },
  {
    id: 'modules',
    label: 'Cambiada por módulos',
    cell: (row) => (row.modules.length > 0 ? row.modules.join(', ') : <span className="text-ink-soft">Ninguno</span>),
  },
  {
    id: 'custom',
    label: 'Cambios propios',
    sort: (row) => row.custom,
    cell: (row) => (row.custom > 0 ? <Badge tone="brand">{row.custom}</Badge> : <span className="text-ink-soft">0</span>),
  },
  {
    id: 'skipped',
    label: 'Sin aplicar',
    sort: (row) => row.skipped,
    cell: (row) => (row.skipped > 0 ? <Badge tone="brand">{row.skipped}</Badge> : <span className="text-ink-soft">0</span>),
  },
]

const SEARCH: SearchConfig<ViewRow> = {
  fields: [
    { id: 'id', label: 'Vista', text: (row) => row.id },
    { id: 'model', label: 'Modelo', text: (row) => row.model },
  ],
}

/**
 * The views of the application, in one list as the "Views" of the technical menu of Odoo. Each one opens its
 * editor (`ViewEditorPage`).
 */
export default function ViewsPage() {
  usePageTitle('Vistas')
  const { actionsHost } = useWorkspace()
  const { registry, version } = useViewRegistry()
  // `version` changes with every change of the registry, so the rows are made again.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `version` is what tells that the registry changed.
  const rows = useMemo(() => viewRows(registry), [registry, version])

  return (
    <div className="flex flex-col gap-6">
      <DevelopmentNotice>Las vistas todavía no están conectadas a un servicio: lo que cambie se guarda solo en este navegador.</DevelopmentNotice>
      <DataTable
        title="Vistas"
        help={HELP}
        searchHost={actionsHost}
        caption="Vistas de las pantallas"
        columns={COLUMNS}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => `/settings/views/${encodeURIComponent(row.id)}`}
        search={SEARCH}
        searchPlaceholder="Buscar una vista o un modelo…"
        emptyText="Ningún módulo definió vistas."
      />
    </div>
  )
}
