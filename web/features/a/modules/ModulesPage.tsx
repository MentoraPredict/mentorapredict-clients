import { getModuleSettings } from '@mentorapredict/core/tenant/api'
import { useCallback } from 'react'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { HiddenTitle } from '@/components/molecules/HiddenTitle'
import { usePageTitle } from '@/pages/usePageTitle'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { ModuleCards } from './ModuleCards'

const HELP =
  'Los módulos instalados en su institución, los de su plan. Abra uno para ver su información y activarlo o desactivarlo. Desactivar un módulo oculta sus opciones y conserva sus datos.'

/** The modules of the plan, as cards with a search bar. Each one opens its own page. */
export default function ModulesPage() {
  usePageTitle('Mis módulos')
  const api = useApi()
  const load = useCallback(() => getModuleSettings(api), [api])
  const { result, reload } = useQuery(load)

  return (
    <>
      {!result?.ok && <HiddenTitle>Mis módulos</HiddenTitle>}
      {!result && <LoadingBlock label="Cargando los módulos…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && (
        <ModuleCards
          title="Mis módulos"
          modules={result.data.modules.filter((module) => module.mandatory || module.contracted)}
          help={HELP}
          emptyText="Su plan todavía no tiene módulos."
          filters
        />
      )}
    </>
  )
}
