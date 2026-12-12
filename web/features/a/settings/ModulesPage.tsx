import { getModuleSettings, setModuleEnabled, type ModuleSetting } from '@mentorapredict/core/tenant/api'
import { MODULES, moduleName, tenantRejection } from '@mentorapredict/core/tenant/modules'
import { useCallback, useState } from 'react'
import { useApi } from '@/api/apiContext'
import type { Failure } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { useWorkspace } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { usePageTitle } from '@/pages/usePageTitle'
import { FailureNotice } from '../identity/FailureNotice'
import { LoadingBlock } from '../identity/LoadingBlock'
import { hasScreens } from './hasScreens'

type Outcome = { ok: true; title: string } | { ok: false; failure: Failure; body: unknown }

const status = (module: ModuleSetting) => {
  if (module.mandatory) return 'Obligatorio'
  return module.enabled ? 'Activo' : 'Desactivado'
}

function ModuleList({ initial }: { initial: ModuleSetting[] }) {
  const api = useApi()
  const { reloadModules } = useWorkspace()
  const [modules, setModules] = useState(initial)
  const [sending, setSending] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  async function toggle(module: ModuleSetting) {
    setSending(module.code)
    setOutcome(null)
    const answer = await setModuleEnabled(api, module.code, !module.enabled)
    setSending(null)
    if (!answer.ok) {
      setOutcome(answer)
      return
    }
    setModules((list) => list.map((item) => (item.code === answer.data.code ? answer.data : item)))
    setOutcome({ ok: true, title: `${moduleName(module.code)}: ${answer.data.enabled ? 'activado' : 'desactivado'}` })
    // The menu of the application shows or hides the sections of the module.
    reloadModules()
  }

  return (
    <>
      {outcome?.ok && <Alert tone="success" focus title={outcome.title} />}
      {outcome && !outcome.ok && (
        <FailureNotice
          failure={outcome.failure}
          {...(outcome.failure === 'conflict' && { title: 'No se aplicó el cambio', body: tenantRejection(outcome.body) })}
        />
      )}
      <ul className="grid gap-4 lg:grid-cols-2">
        {modules.map((module) => (
          <li key={module.code}>
            <Card className="flex h-full flex-col items-start gap-3 p-5">
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">{moduleName(module.code)}</h2>
                <Badge tone={module.enabled ? 'brand' : 'neutral'}>{status(module)}</Badge>
              </div>
              <p className="text-ink-soft">{MODULES[module.code]?.description}</p>
              {!module.mandatory && !hasScreens(module.code) && <Badge>Pantallas en desarrollo</Badge>}
              {!module.mandatory && module.requires.length > 0 && (
                <p className="text-sm text-ink-soft">Requiere: {module.requires.map(moduleName).join(', ')}.</p>
              )}
              {!module.mandatory && (
                <Button
                  variant="secondary"
                  aria-label={`${module.enabled ? 'Desactivar' : 'Activar'} ${moduleName(module.code)}`}
                  busy={sending === module.code}
                  disabled={sending !== null}
                  onClick={() => void toggle(module)}
                >
                  {module.enabled ? 'Desactivar' : 'Activar'}
                </Button>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </>
  )
}

export default function ModulesPage() {
  usePageTitle('Módulos')
  const api = useApi()
  const load = useCallback(() => getModuleSettings(api), [api])
  const { result, reload } = useQuery(load)

  return (
    <>
      <PageHeader
        title="Módulos"
        lead="Los módulos de su plan. Desactivar un módulo oculta sus opciones y conserva sus datos."
      />
      {!result && <LoadingBlock label="Cargando los módulos…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && <ModuleList initial={result.data.modules.filter((module) => module.mandatory || module.contracted)} />}
    </>
  )
}
