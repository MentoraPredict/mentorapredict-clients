import type { SearchConfig } from '@mentorapredict/core/query/tableQuery'
import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { useWorkspace } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import type { AccessProvider } from '../identity/api'
import { KINDS, MAX_PROVIDERS, PROVIDERS_PATH, providerPath, stateText } from './providers'

/** A provider and the place where the sign-in offers it. */
interface ProviderItem extends AccessProvider {
  position: number
}

const SEARCH: SearchConfig<ProviderItem> = {
  fields: [
    { id: 'name', label: 'Nombre', text: (provider) => provider.name },
    { id: 'kind', label: 'Tipo', text: (provider) => KINDS[provider.kind] ?? provider.kind },
  ],
  filters: [
    { id: 'active', label: 'Activos', group: 'Estado', test: (provider) => provider.enabled },
    { id: 'inactive', label: 'Inactivos', group: 'Estado', test: (provider) => !provider.enabled },
  ],
  groups: [{ id: 'kind', label: 'Tipo', keys: (provider) => [provider.kind], valueLabel: (key) => KINDS[key as AccessProvider['kind']] ?? key }],
}

const COLUMNS: readonly Column<ProviderItem>[] = [
  { id: 'name', label: 'Nombre', sort: (provider) => provider.name, cell: (provider) => <span className="font-semibold break-all">{provider.name}</span> },
  { id: 'kind', label: 'Tipo', sort: (provider) => KINDS[provider.kind] ?? provider.kind, cell: (provider) => <Badge>{KINDS[provider.kind] ?? provider.kind}</Badge> },
  {
    id: 'state',
    label: 'Estado',
    sort: (provider) => stateText(provider),
    cell: (provider) => <Badge tone={provider.enabled ? 'brand' : 'neutral'}>{stateText(provider)}</Badge>,
  },
  { id: 'position', label: 'Orden', className: 'w-24', sort: (provider) => provider.position, cell: (provider) => provider.position },
]

const HELP =
  'Los métodos con los que se ingresa a su institución, en el orden en que se ofrecen. Abra uno para activarlo o desactivarlo, cambiar su posición y, si tiene ajustes propios, configurarlo. Siempre debe quedar uno activo.'

/** The access methods in a table, as every list: the row opens the method, and "Nuevo método" adds one. */
export function ProviderList({ providers }: { providers: readonly AccessProvider[] }) {
  const { actionsHost } = useWorkspace()
  const full = providers.length >= MAX_PROVIDERS

  return (
    <DataTable
      title="Métodos de acceso"
      help={HELP}
      searchHost={actionsHost}
      caption="Métodos de acceso, en el orden en que se ofrecen"
      columns={COLUMNS}
      rows={providers.map((provider, index): ProviderItem => ({ ...provider, position: index + 1 }))}
      rowKey={(provider) => provider.id}
      rowLabel={(provider) => provider.name}
      rowHref={(provider) => providerPath(provider.id)}
      search={SEARCH}
      searchPlaceholder="Buscar un método de acceso…"
      emptyText="Aún no hay métodos de acceso."
      emptyHelp="Pulse «Nuevo método» para añadir el primero."
      actions={
        <>
          {full ? (
            <Button disabled>
              <Plus className="size-4" aria-hidden="true" />
              Nuevo método
            </Button>
          ) : (
            <Link to={`${PROVIDERS_PATH}/new`} className={buttonStyles('primary')}>
              <Plus className="size-4" aria-hidden="true" />
              Nuevo método
            </Link>
          )}
          {full && <p className="text-sm font-semibold text-warning">La institución alcanzó el máximo de {MAX_PROVIDERS} métodos.</p>}
        </>
      }
    />
  )
}
