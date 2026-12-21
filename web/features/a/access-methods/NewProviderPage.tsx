import { useCallback, useId, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { useDetailCrumb } from '@/app/workspaceContext'
import { SaveActions } from '@/app/SaveActions'
import { Input } from '@/components/atoms/Input'
import { Select } from '@/components/atoms/Select'
import { Alert } from '@/components/molecules/Alert'
import { Field } from '@/components/molecules/Field'
import { RecordSheet, RecordValue } from '@/components/templates/RecordSheet'
import { usePageTitle } from '@/pages/usePageTitle'
import { addAccessProvider, getAccessProviders, type AccessProviderKind } from '../identity/api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { additionFailure, KINDS, MAX_PROVIDERS, PROVIDERS_PATH, providerPath, type ProviderFailure } from './providers'

const LEAD = 'Escriba el nombre y elija el tipo. Se crea desactivado y al final de la lista; al terminar se abre para configurarlo.'

/** The same page as any access method, empty: the name and the type can only be chosen now. */
export function NewProviderPage() {
  usePageTitle('Nuevo método de acceso')
  useDetailCrumb('Nuevo método')
  const api = useApi()
  const load = useCallback(() => getAccessProviders(api), [api])
  const { result, reload } = useQuery(load)

  if (!result) return <LoadingBlock label="Cargando los métodos de acceso…" />
  if (!result.ok) return <FailureNotice failure={result.failure} onRetry={reload} />
  if (result.data.providers.length >= MAX_PROVIDERS) {
    return (
      <>
        <Alert tone="warning" title="No se pueden añadir más métodos">
          <p>La institución alcanzó el máximo de {MAX_PROVIDERS} métodos de acceso.</p>
        </Alert>
        <Link to={PROVIDERS_PATH} className="text-brand underline">
          Volver a los métodos de acceso
        </Link>
      </>
    )
  }
  return <NewProviderForm />
}

function NewProviderForm() {
  const api = useApi()
  const navigate = useNavigate()
  const formId = useId()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<AccessProviderKind>('OIDC')
  const [attempted, setAttempted] = useState(false)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState<ProviderFailure | null>(null)
  const missing = attempted && !name.trim()

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setAttempted(true)
    if (sending || !name.trim()) return
    setSending(true)
    setFailed(null)
    const answer = await addAccessProvider(api, { kind, name: name.trim() })
    if (!answer.ok) {
      setFailed(additionFailure(answer))
      setSending(false)
      return
    }
    void navigate(providerPath(answer.data.id), { state: { created: true } })
  }

  return (
    <form id={formId} onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
      <SaveActions dirty form={formId} sending={sending} onDiscard={() => void navigate(PROVIDERS_PATH)} />
      {failed && (
        <FailureNotice failure={failed.failure} {...(failed.title ? { title: failed.title } : {})} {...(failed.body ? { body: failed.body } : {})} />
      )}
      <RecordSheet
        title="Nuevo método de acceso"
        lead={LEAD}
        fields={
          <>
            <Field label="Nombre" htmlFor="provider-name">
              <Input
                id="provider-name"
                value={name}
                maxLength={80}
                autoComplete="off"
                placeholder="Por ejemplo, Google institucional"
                disabled={sending}
                {...(missing ? { 'aria-invalid': true, 'aria-describedby': 'provider-name-error' } : {})}
                onChange={(event) => setName(event.target.value)}
              />
              {missing && (
                <p id="provider-name-error" className="mt-1 text-sm font-semibold text-danger">
                  Escriba el nombre del método.
                </p>
              )}
            </Field>
            <Field label="Tipo" htmlFor="provider-kind">
              <Select
                id="provider-kind"
                value={kind}
                disabled={sending}
                className="w-full max-w-60"
                onChange={(event) => setKind(event.target.value as AccessProviderKind)}
              >
                {Object.entries(KINDS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
          </>
        }
        secondary={
          <>
            <Field label="Estado">
              <RecordValue>Se creará desactivado</RecordValue>
            </Field>
            <Field label="Posición">
              <RecordValue>Al final de la lista</RecordValue>
            </Field>
          </>
        }
      />
    </form>
  )
}
