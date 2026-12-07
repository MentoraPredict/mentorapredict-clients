import { getModuleSettings } from '@mentorapredict/core/tenant/api'
import { MODULES, moduleName } from '@mentorapredict/core/tenant/modules'
import { useCallback } from 'react'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { Badge } from '@/components/atoms/Badge'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { usePageTitle } from '@/pages/usePageTitle'
import { FailureNotice } from '../identity/FailureNotice'
import { LoadingBlock } from '../identity/LoadingBlock'
import { hasScreens } from './hasScreens'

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
      <PageHeader title="Catálogo de módulos" lead="Módulos que puede incorporar a su plan." />
      {!result && <LoadingBlock label="Cargando el catálogo…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && available.length === 0 && <Alert tone="info" title="Su plan incluye todos los módulos disponibles" />}
      {available.length > 0 && (
        <>
          <Alert tone="info" title="Cómo incorporar un módulo">
            <p>Solicítelo al proveedor de MentoraPredict. Cuando esté en su plan, aparecerá en «Módulos» para activarlo.</p>
          </Alert>
          <ul className="grid gap-4 lg:grid-cols-2">
            {available.map((module) => (
              <li key={module.code}>
                <Card className="flex h-full flex-col items-start gap-3 p-5">
                  <h2 className="text-lg font-bold">{moduleName(module.code)}</h2>
                  <p className="text-ink-soft">{MODULES[module.code]?.description}</p>
                  {module.requires.length > 0 && (
                    <p className="text-sm text-ink-soft">Requiere: {module.requires.map(moduleName).join(', ')}.</p>
                  )}
                  {!hasScreens(module.code) && <Badge>Pantallas en desarrollo</Badge>}
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
