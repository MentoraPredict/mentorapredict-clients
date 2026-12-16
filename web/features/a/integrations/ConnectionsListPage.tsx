import { listIntegrations, type Integration } from '@mentorapredict/core/integrations/api'
import { KIND_NAMES, PROVIDER_NAMES, STATUS_NAMES } from '@mentorapredict/core/integrations/texts'
import type { SearchConfig } from '@mentorapredict/core/query/tableQuery'
import { Plus } from 'lucide-react'
import { useCallback } from 'react'
import { Link } from 'react-router'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { useWorkspace } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { DevelopmentNotice } from '@/components/molecules/DevelopmentNotice'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { usePageTitle } from '@/pages/usePageTitle'
import { formatMoment } from './format'
import { destinationOf, EnabledBadge, INTEGRATIONS_PATH, integrationPath, NOTICE, StatusBadge } from './parts'

const SEARCH: SearchConfig<Integration> = {
  fields: [
    { id: 'name', label: 'Nombre', text: (item) => item.name },
    { id: 'provider', label: 'Proveedor', text: (item) => PROVIDER_NAMES[item.provider] },
    { id: 'destination', label: 'Destino', text: destinationOf },
  ],
  filters: [
    { id: 'on', label: 'Activas', group: 'Funcionamiento', test: (item) => item.enabled },
    { id: 'off', label: 'Apagadas', group: 'Funcionamiento', test: (item) => !item.enabled },
    { id: 'failing', label: 'Con fallas', group: 'Estado', test: (item) => item.status === 'FAILING' },
  ],
  groups: [
    { id: 'kind', label: 'Tipo', keys: (item) => [item.kind], valueLabel: (key) => KIND_NAMES[key as Integration['kind']] },
    { id: 'status', label: 'Estado', keys: (item) => [item.status], valueLabel: (key) => STATUS_NAMES[key as Integration['status']] },
  ],
}

const COLUMNS: readonly Column<Integration>[] = [
  { id: 'name', label: 'Nombre', sort: (item) => item.name, cell: (item) => <span className="font-semibold break-all">{item.name}</span> },
  { id: 'kind', label: 'Tipo', sort: (item) => KIND_NAMES[item.kind], cell: (item) => <Badge>{KIND_NAMES[item.kind]}</Badge> },
  { id: 'provider', label: 'Proveedor', sort: (item) => PROVIDER_NAMES[item.provider], cell: (item) => PROVIDER_NAMES[item.provider] },
  { id: 'destination', label: 'Destino', sort: destinationOf, cell: (item) => <span className="break-all text-ink-soft">{destinationOf(item)}</span> },
  { id: 'status', label: 'Estado', sort: (item) => STATUS_NAMES[item.status], cell: (item) => <StatusBadge status={item.status} /> },
  { id: 'enabled', label: 'Funcionamiento', sort: (item) => Number(item.enabled), cell: (item) => <EnabledBadge enabled={item.enabled} /> },
  { id: 'tested', label: 'Última prueba', sort: (item) => item.lastTest?.testedAt ?? '', cell: (item) => (item.lastTest ? formatMoment(item.lastTest.testedAt) : 'Sin probar') },
]

const HELP =
  'Las conexiones con otros sistemas (n8n o un webhook) y con modelos de IA. Abra una para cambiar su dirección o su clave, probarla, encenderla o apagarla. La clave se guarda en el servicio y nunca se vuelve a mostrar.'

/** "Conexiones": every integration of the institution in one table; the row opens it and "Nueva conexión" adds one. */
export default function ConnectionsListPage() {
  usePageTitle('Conexiones')
  const api = useApi()
  const { actionsHost } = useWorkspace()
  const load = useCallback(() => listIntegrations(api), [api])
  const { result, reload } = useQuery(load)

  if (!result) return <LoadingBlock label="Cargando las conexiones…" />
  if (!result.ok) return <FailureNotice failure={result.failure} onRetry={reload} />
  return (
    <>
      <DevelopmentNotice>{NOTICE}</DevelopmentNotice>
      <DataTable
        title="Conexiones"
        help={HELP}
        searchHost={actionsHost}
        caption="Conexiones de la institución"
        columns={COLUMNS}
        rows={result.data.items}
        rowKey={(item) => item.id}
        rowLabel={(item) => item.name}
        rowHref={(item) => integrationPath(item.id)}
        search={SEARCH}
        searchPlaceholder="Buscar una conexión…"
        emptyText="Aún no hay conexiones."
        emptyHelp="Pulse «Nueva conexión» para añadir la primera."
        actions={
          <Link to={`${INTEGRATIONS_PATH}/new`} className={buttonStyles('primary')}>
            <Plus className="size-4" aria-hidden="true" />
            Nueva conexión
          </Link>
        }
      />
    </>
  )
}
