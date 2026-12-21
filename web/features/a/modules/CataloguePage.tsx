import { getModuleSettings } from '@mentorapredict/core/tenant/api'
import { useCallback } from 'react'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { Alert } from '@/components/molecules/Alert'
import { HiddenTitle } from '@/components/molecules/HiddenTitle'
import { usePageTitle } from '@/pages/usePageTitle'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { ModuleCards } from './ModuleCards'

const HELP = 'Los módulos que puede adquirir o instalar. Abra uno para ver su información. Solo informa: no se instala desde aquí.'

/**
 * The modules that the plan does not include. It informs and does not install: an institution cannot
 * give itself a module that it has not contracted.
 */
export default function CataloguePage() {
  usePageTitle('Catálogo de módulos')
  const api = useApi()
  const load = useCallback(() => getModuleSettings(api), [api])
  const { result, reload } = useQuery(load)
  const available = result?.ok ? result.data.modules.filter((module) => !module.mandatory && !module.contracted) : []

  return (
    <>
      {!result?.ok && <HiddenTitle>Catálogo de módulos</HiddenTitle>}
      {!result && <LoadingBlock label="Cargando el catálogo…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && available.length === 0 && <Alert tone="info" title="Su plan incluye todos los módulos disponibles" />}
      {available.length > 0 && (
        <>
          <Alert tone="info" title="Cómo adquirir un módulo">
            <p>Solicítelo al proveedor de MentoraPredict. Cuando esté en su plan, aparecerá en «Mis módulos» para activarlo.</p>
          </Alert>
          <ModuleCards title="Catálogo de módulos" modules={available} help={HELP} emptyText="No hay módulos para adquirir." />
        </>
      )}
    </>
  )
}
