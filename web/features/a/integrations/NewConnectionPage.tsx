import { createIntegration, type IntegrationKind, type IntegrationProvider, type IntegrationRequest } from '@mentorapredict/core/integrations/api'
import { KIND_NAMES, PROVIDER_NAMES, PROVIDER_RULES, providersOf } from '@mentorapredict/core/integrations/texts'
import { useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useApi } from '@/api/apiContext'
import { SaveActions } from '@/app/SaveActions'
import { useDetailCrumb } from '@/app/workspaceContext'
import { Select } from '@/components/atoms/Select'
import { DevelopmentNotice } from '@/components/molecules/DevelopmentNotice'
import { Field } from '@/components/molecules/Field'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { RecordSheet, RecordValue } from '@/components/templates/RecordSheet'
import { usePageTitle } from '@/pages/usePageTitle'
import { ConnectionFields } from './ConnectionFields'
import { failedOf, INTEGRATIONS_PATH, integrationPath, NOTICE, type Failed } from './parts'
import { problemsOf, type Draft } from './validation'

const LEAD =
  'Elija qué quiere conectar y complete los datos. Se crea apagada y sin probar; al terminar se abre para que pueda probarla y encenderla.'

const EMPTY: Draft = { name: '', endpoint: '', model: '', secret: '' }

/** The request that the draft makes: only what the provider uses, and the secret only when one was typed. */
function requestOf(kind: IntegrationKind, provider: IntegrationProvider, draft: Draft): IntegrationRequest {
  const rules = PROVIDER_RULES[provider]
  return {
    kind,
    provider,
    name: draft.name.trim(),
    ...(rules.endpoint === 'required' && { endpoint: draft.endpoint.trim() }),
    ...(rules.model && { model: draft.model.trim() }),
    ...(rules.secret !== 'none' && draft.secret !== '' && { secret: draft.secret }),
  }
}

/** The same sheet as any connection, empty: the kind and the provider can only be chosen now. */
export default function NewConnectionPage() {
  usePageTitle('Nueva conexión')
  useDetailCrumb('Nueva conexión')
  const api = useApi()
  const navigate = useNavigate()
  const formId = useId()
  const [kind, setKind] = useState<IntegrationKind>('AUTOMATION')
  const [provider, setProvider] = useState<IntegrationProvider>('N8N')
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [attempted, setAttempted] = useState(false)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState<Failed | null>(null)
  const problems = attempted ? problemsOf(provider, draft) : {}

  const chooseKind = (next: IntegrationKind) => {
    setKind(next)
    setProvider(providersOf(next)[0]!)
    setDraft(EMPTY)
    setAttempted(false)
  }

  const chooseProvider = (next: IntegrationProvider) => {
    setProvider(next)
    // What was typed for another provider does not carry over, except the name.
    setDraft({ ...EMPTY, name: draft.name })
    setAttempted(false)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setAttempted(true)
    if (sending || Object.keys(problemsOf(provider, draft)).length > 0) return
    setSending(true)
    setFailed(null)
    const answer = await createIntegration(api, requestOf(kind, provider, draft))
    if (!answer.ok) {
      setFailed(failedOf(answer.failure))
      setSending(false)
      return
    }
    void navigate(integrationPath(answer.data.id), { state: { created: true } })
  }

  return (
    <form id={formId} onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
      <SaveActions dirty form={formId} sending={sending} onDiscard={() => void navigate(INTEGRATIONS_PATH)} />
      <DevelopmentNotice>{NOTICE}</DevelopmentNotice>
      {failed && <FailureNotice failure={failed.failure} {...(failed.title ? { title: failed.title } : {})} {...(failed.body ? { body: failed.body } : {})} />}
      <RecordSheet
        title="Nueva conexión"
        lead={LEAD}
        tabsLabel="Datos de la conexión"
        fields={<ConnectionFields provider={provider} draft={draft} onChange={setDraft} problems={problems} disabled={sending} />}
        secondary={
          <>
            <Field label="Tipo" htmlFor="connection-kind">
              <Select id="connection-kind" value={kind} disabled={sending} className="w-full max-w-60" onChange={(event) => chooseKind(event.target.value as IntegrationKind)}>
                {(Object.keys(KIND_NAMES) as IntegrationKind[]).map((value) => (
                  <option key={value} value={value}>
                    {KIND_NAMES[value]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Proveedor" htmlFor="connection-provider">
              <Select
                id="connection-provider"
                value={provider}
                disabled={sending}
                className="w-full max-w-60"
                onChange={(event) => chooseProvider(event.target.value as IntegrationProvider)}
              >
                {providersOf(kind).map((value) => (
                  <option key={value} value={value}>
                    {PROVIDER_NAMES[value]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Estado">
              <RecordValue>Se creará apagada y sin probar</RecordValue>
            </Field>
          </>
        }
      />
    </form>
  )
}
