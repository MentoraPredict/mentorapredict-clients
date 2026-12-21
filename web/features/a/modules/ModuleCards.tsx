import type { FilterOption, SearchConfig } from '@mentorapredict/core/query/tableQuery'
import type { ModuleSetting } from '@mentorapredict/core/tenant/api'
import { MODULES, moduleName } from '@mentorapredict/core/tenant/modules'
import { useWorkspace } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { CardGrid } from '@/components/organisms/CardGrid'
import { modulePath, STATE_TEXT, stateOf } from './moduleInfo'

const FIELDS: SearchConfig<ModuleSetting>['fields'] = [
  { id: 'name', label: 'Nombre', text: (module) => moduleName(module.code) },
  { id: 'description', label: 'Descripción', text: (module) => MODULES[module.code]?.description ?? '' },
  { id: 'code', label: 'Código', text: (module) => module.code },
]

const STATE_FILTERS: readonly FilterOption<ModuleSetting>[] = [
  { id: 'active', label: 'Activos', group: 'Estado', test: (module) => stateOf(module) === 'active' },
  { id: 'inactive', label: 'Desactivados', group: 'Estado', test: (module) => stateOf(module) === 'inactive' },
  { id: 'mandatory', label: 'Obligatorios', group: 'Estado', test: (module) => stateOf(module) === 'mandatory' },
]

interface ModuleCardsProps {
  title: string
  modules: readonly ModuleSetting[]
  help: string
  emptyText: string
  /** Filters by state make sense for the modules of the plan, not for the ones outside it. */
  filters?: boolean
}

/** The modules as simple cards: the name, the state and one line. The rest is in the page of each module. */
export function ModuleCards({ title, modules, help, emptyText, filters = false }: ModuleCardsProps) {
  const { actionsHost } = useWorkspace()
  const search: SearchConfig<ModuleSetting> = filters ? { fields: FIELDS, filters: STATE_FILTERS } : { fields: FIELDS }

  return (
    <CardGrid
      title={title}
      items={modules}
      itemKey={(module) => module.code}
      itemHref={(module) => modulePath(module.code)}
      itemLabel={(module) => moduleName(module.code)}
      search={search}
      searchPlaceholder="Buscar un módulo…"
      searchHost={actionsHost}
      help={help}
      emptyText={emptyText}
      card={(module) => (
        <>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="text-lg font-bold">{moduleName(module.code)}</h2>
            <Badge tone={stateOf(module) === 'active' ? 'brand' : 'neutral'}>{STATE_TEXT[stateOf(module)]}</Badge>
          </div>
          <p className="line-clamp-2 text-ink-soft">{MODULES[module.code]?.description}</p>
        </>
      )}
    />
  )
}
