import { getModuleSettings, moduleHistoryPath, setModuleEnabled, type ModuleSetting } from '@mentorapredict/core/tenant/api'
import { MODULES, moduleName, tenantRejection } from '@mentorapredict/core/tenant/modules'
import { Power, PowerOff } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useApi } from '@/api/apiContext'
import type { Failure } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { PageActions } from '@/app/PageActions'
import { useDetailCrumb, useWorkspace } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { ActionsMenu, type ActionItem } from '@/components/molecules/ActionsMenu'
import { Alert } from '@/components/molecules/Alert'
import { Field, FieldGroup } from '@/components/molecules/Field'
import { RecordHistory } from '@/components/organisms/RecordHistory'
import { RecordSheet, RecordValue } from '@/components/templates/RecordSheet'
import { usePageTitle } from '@/pages/usePageTitle'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { hasScreens } from './hasScreens'
import { modulePath, STATE_TEXT, stateOf } from './moduleInfo'

type Outcome = { ok: true; title: string } | { ok: false; failure: Failure; body: unknown }

const LEAD =
  'La información general del módulo y lo que necesita para funcionar. Se activa o se desactiva desde «Acciones». Desactivarlo oculta sus opciones y conserva sus datos. Debajo queda el historial: quién lo activó o desactivó y cuándo.'

const names = (codes: readonly string[]) =>
  codes.length === 0 ? (
    <span className="text-ink-soft">Ninguno</span>
  ) : (
    <ul className="flex flex-wrap gap-2">
      {codes.map((code) => (
        <li key={code}>
          <Link to={modulePath(code)} className="text-brand underline-offset-2 hover:underline">
            {moduleName(code)}
          </Link>
        </li>
      ))}
    </ul>
  )

interface ModuleSheetProps {
  initial: ModuleSetting[]
  code: string
}

function ModuleSheet({ initial, code }: ModuleSheetProps) {
  const api = useApi()
  const { reloadModules } = useWorkspace()
  const [modules, setModules] = useState(initial)
  const [sending, setSending] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  // Grows with every change, so the history is read again.
  const [changes, setChanges] = useState(0)
  const module = modules.find((item) => item.code === code)!
  const state = stateOf(module)
  const name = moduleName(code)
  const neededBy = modules.filter((item) => item.requires.includes(code)).map((item) => item.code)

  async function toggle() {
    setSending(true)
    setOutcome(null)
    const answer = await setModuleEnabled(api, code, !module.enabled)
    setSending(false)
    if (!answer.ok) {
      setOutcome(answer)
      return
    }
    setModules((list) => list.map((item) => (item.code === answer.data.code ? answer.data : item)))
    setOutcome({ ok: true, title: `${name}: ${answer.data.enabled ? 'activado' : 'desactivado'}` })
    setChanges((count) => count + 1)
    // The menu of the application shows or hides the sections of the module.
    reloadModules()
  }

  // Why the module cannot be turned on or off, when it cannot.
  const blocked =
    state === 'mandatory'
      ? 'Es obligatorio: no se puede desactivar.'
      : state === 'outside'
        ? 'No está en su plan. Solicítelo al proveedor de MentoraPredict.'
        : sending
          ? 'Se está aplicando el cambio.'
          : undefined
  const action: ActionItem = module.enabled
    ? { id: 'turn', label: 'Desactivar', icon: PowerOff, ...(blocked ? { unavailable: blocked } : { onSelect: () => void toggle() }) }
    : { id: 'turn', label: 'Activar', icon: Power, ...(blocked ? { unavailable: blocked } : { onSelect: () => void toggle() }) }

  return (
    <>
      <PageActions>
        <ActionsMenu items={[action]} />
      </PageActions>

      {outcome?.ok && <Alert tone="success" focus title={outcome.title} />}
      {outcome && !outcome.ok && (
        <FailureNotice
          failure={outcome.failure}
          {...(outcome.failure === 'conflict' && { title: 'No se aplicó el cambio', body: tenantRejection(outcome.body) })}
        />
      )}
      <RecordHistory path={moduleHistoryPath(code)} version={changes}>
        <RecordSheet
          title={name}
          lead={LEAD}
          intro={
            <FieldGroup>
              <Field label="Descripción">{MODULES[code]?.description}</Field>
            </FieldGroup>
          }
          fields={
            <>
              <Field label="Código">
                <RecordValue>
                  <span className="font-mono">{code}</span>
                </RecordValue>
              </Field>
              <Field label="Estado">
                <RecordValue>
                  <Badge tone={state === 'active' ? 'brand' : 'neutral'}>{STATE_TEXT[state]}</Badge>
                </RecordValue>
              </Field>
              <Field label="Plan">
                <RecordValue>{state === 'outside' ? 'No está en su plan' : state === 'mandatory' ? 'Incluido siempre' : 'Incluido en su plan'}</RecordValue>
              </Field>
            </>
          }
          secondary={
            <>
              <Field label="Requiere">
                <RecordValue>{names(module.requires)}</RecordValue>
              </Field>
              <Field label="Lo necesitan">
                <RecordValue>{names(neededBy)}</RecordValue>
              </Field>
              <Field label="Pantallas">
                <RecordValue>{hasScreens(code) || state === 'mandatory' ? 'Disponibles' : <Badge>En desarrollo</Badge>}</RecordValue>
              </Field>
            </>
          }
        />
      </RecordHistory>
    </>
  )
}

/** The page of one module: its general information, and the action to turn it on or off. */
export default function ModulePage() {
  const { code = '' } = useParams()
  const api = useApi()
  const load = useCallback(() => getModuleSettings(api), [api])
  const { result, reload } = useQuery(load)
  const known = result?.ok && result.data.modules.some((item) => item.code === code)
  usePageTitle(known ? moduleName(code) : 'Módulo')
  useDetailCrumb(known ? moduleName(code) : undefined)

  if (!result) return <LoadingBlock label="Cargando el módulo…" />
  if (!result.ok) return <FailureNotice failure={result.failure} onRetry={reload} />
  if (!known) {
    return (
      <>
        <FailureNotice failure="not-found" title="Módulo no encontrado" body="La plataforma no tiene un módulo con ese código." />
        <Link to="/modules" className="text-brand underline">
          Volver a mis módulos
        </Link>
      </>
    )
  }
  return <ModuleSheet initial={result.data.modules} code={code} />
}
