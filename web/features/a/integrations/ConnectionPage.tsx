import {
  changeIntegration,
  readIntegration,
  testIntegration,
  type Integration,
  type IntegrationTest,
} from '@mentorapredict/core/integrations/api'
import { Power, PowerOff, PlugZap } from 'lucide-react'
import { useCallback, useId, useState, type FormEvent } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { PageActions } from '@/app/PageActions'
import { useDetailCrumb } from '@/app/workspaceContext'
import { ActionsMenu, type ActionItem } from '@/components/molecules/ActionsMenu'
import { DevelopmentNotice } from '@/components/molecules/DevelopmentNotice'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { SaveButtons } from '@/components/molecules/SaveButtons'
import { RecordSheet } from '@/components/templates/RecordSheet'
import { usePageTitle } from '@/pages/usePageTitle'
import { changeOf, draftOf, isDirty } from './connectionDraft'
import { ConnectionFacts } from './ConnectionFacts'
import { ConnectionFields } from './ConnectionFields'
import { ConnectionNotices } from './ConnectionNotices'
import { DeliveriesTable } from './DeliveriesTable'
import { failedOf, INTEGRATIONS_PATH, NOTICE, type Failed } from './parts'
import { problemsOf, type Draft } from './validation'

const LEAD =
  'Cambie el nombre, la dirección o la clave, pruebe la conexión y enciéndala o apáguela desde «Acciones». Una conexión apagada no envía nada. Cambiar la dirección, el modelo o la clave obliga a probarla de nuevo.'

/** The page of one connection: its data, its last test and, in a tab, what was sent through it. */
export default function ConnectionPage() {
  const { integrationId = '' } = useParams()
  const created = (useLocation().state as { created?: boolean } | null)?.created === true
  const api = useApi()
  const load = useCallback(() => readIntegration(api, integrationId), [api, integrationId])
  const { result, reload } = useQuery(load)
  // The last thing that the service said about it (after saving, turning it on or testing it), so the page does not load again.
  const [fresh, setFresh] = useState<Integration | null>(null)
  const [saved, setSaved] = useState(false)
  const item = fresh?.id === integrationId ? fresh : result?.ok ? result.data : undefined
  usePageTitle(item?.name ?? 'Conexión')
  useDetailCrumb(item?.name)

  if (!item) {
    if (!result) return <LoadingBlock label="Cargando la conexión…" />
    if (!result.ok && result.failure === 'not-found') {
      return (
        <>
          <FailureNotice failure="not-found" title="Conexión no encontrada" body="Su institución no tiene una conexión con ese identificador." />
          <Link to={INTEGRATIONS_PATH} className="text-brand underline">
            Volver a las conexiones
          </Link>
        </>
      )
    }
    return result.ok ? null : <FailureNotice failure={result.failure} onRetry={reload} />
  }
  return (
    <ConnectionEditor
      key={item.updatedAt}
      item={item}
      created={created && !saved}
      saved={saved}
      onChanged={(next, wasSaved = false) => {
        setFresh(next)
        if (wasSaved) setSaved(true)
      }}
    />
  )
}

/** Turning the connection on or off and testing it; `blocked` says why neither can be done now. */
function connectionActions(enabled: boolean, blocked: string | undefined, turn: (on: boolean) => Promise<void>, test: () => Promise<void>): ActionItem[] {
  const run = (action: () => Promise<void>) => (blocked ? { unavailable: blocked } : { onSelect: () => void action() })
  return [
    { id: 'turn', label: enabled ? 'Apagar' : 'Encender', icon: enabled ? PowerOff : Power, ...run(() => turn(!enabled)) },
    { id: 'test', label: 'Probar la conexión', icon: PlugZap, ...run(test) },
  ]
}

interface ConnectionEditorProps {
  item: Integration
  created: boolean
  saved: boolean
  onChanged: (next: Integration, saved?: boolean) => void
}

function ConnectionEditor({ item, created, saved, onChanged }: ConnectionEditorProps) {
  const api = useApi()
  const formId = useId()
  const initial = draftOf(item)
  const [draft, setDraft] = useState<Draft>(initial)
  const [attempted, setAttempted] = useState(false)
  const [sending, setSending] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<Failed | null>(null)
  const [tested, setTested] = useState<IntegrationTest | null>(null)

  const dirty = isDirty(item, draft)
  const problems = attempted ? problemsOf(item.provider, draft) : {}
  const working = sending || busy

  async function save(event: FormEvent) {
    event.preventDefault()
    setAttempted(true)
    if (working || !dirty || Object.keys(problemsOf(item.provider, draft)).length > 0) return
    const change = changeOf(item, draft)
    setSending(true)
    setFailed(null)
    setTested(null)
    const answer = await changeIntegration(api, item.id, change)
    setSending(false)
    if (!answer.ok) return setFailed(failedOf(answer.failure))
    onChanged(answer.data, true)
  }

  async function turn(enabled: boolean) {
    setBusy(true)
    setFailed(null)
    const answer = await changeIntegration(api, item.id, { enabled })
    setBusy(false)
    if (!answer.ok) return setFailed(failedOf(answer.failure))
    onChanged(answer.data)
  }

  async function runTest() {
    setBusy(true)
    setFailed(null)
    setTested(null)
    const answer = await testIntegration(api, item.id)
    if (!answer.ok) {
      setBusy(false)
      return setFailed(failedOf(answer.failure))
    }
    setTested(answer.data)
    // The service now has the result and the new state: read them again.
    const now = await readIntegration(api, item.id)
    setBusy(false)
    if (now.ok) onChanged(now.data)
  }

  const blocked = dirty ? 'Guarde o descarte los cambios primero.' : working ? 'Hay una operación en curso.' : undefined
  const items = connectionActions(item.enabled, blocked, turn, runTest)

  return (
    <form id={formId} onSubmit={(event) => void save(event)} noValidate className="flex flex-col gap-4">
      <PageActions>
        <SaveButtons
          dirty={dirty}
          sending={sending}
          form={formId}
          onDiscard={() => {
            setDraft(initial)
            setAttempted(false)
            setFailed(null)
          }}
        />
        <ActionsMenu items={items} />
      </PageActions>

      <DevelopmentNotice>{NOTICE}</DevelopmentNotice>
      <ConnectionNotices item={item} created={created} saved={saved && !dirty && !tested} tested={tested} failed={failed} />

      <RecordSheet
        title={item.name}
        lead={LEAD}
        tabsLabel="Datos de la conexión"
        fields={<ConnectionFields provider={item.provider} draft={draft} onChange={setDraft} problems={problems} disabled={sending} secretSet={item.secretSet} />}
        secondary={<ConnectionFacts item={item} />}
        tabs={[
          {
            id: 'deliveries',
            label: 'Envíos',
            content: <DeliveriesTable key={item.lastTest?.testedAt ?? 'none'} caption={`Envíos de ${item.name}`} integrationId={item.id} />,
          },
        ]}
      />
    </form>
  )
}
