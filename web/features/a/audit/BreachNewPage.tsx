import { registerBreach, type BreachRegistration } from '@mentorapredict/core/audit/api'
import { RESOURCE_NAMES } from '@mentorapredict/core/audit/texts'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useApi } from '@/api/apiContext'
import type { Failure } from '@/api/client'
import { Button } from '@/components/atoms/Button'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { Card } from '@/components/atoms/Card'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { PageHeader } from '@/components/molecules/PageHeader'
import { SelectField } from '@/components/molecules/SelectField'
import { TextField } from '@/components/molecules/TextField'
import { TextareaField } from '@/components/molecules/TextareaField'
import { usePageTitle } from '@/pages/usePageTitle'
import { instantOf } from './format'
import { useActors } from './useActors'

const EMPTY = { knownAt: '', summary: '', from: '', to: '', actorId: '', resourceType: '' }
type Draft = typeof EMPTY

/** The complaint of each field that cannot be sent as it is. */
function problemsOf(draft: Draft, now = Date.now()): Partial<Record<keyof Draft, string>> {
  const required = (value: string) => (value.trim() ? undefined : 'Complete este campo.')
  const future = draft.knownAt && Date.parse(instantOf(draft.knownAt)) > now
  const backwards = draft.from && draft.to && draft.to <= draft.from
  return {
    knownAt: required(draft.knownAt) ?? (future ? 'No puede ser una fecha futura.' : undefined),
    summary: required(draft.summary),
    from: required(draft.from),
    to: required(draft.to) ?? (backwards ? 'Debe ser posterior al inicio.' : undefined),
  }
}

const registrationOf = (draft: Draft): BreachRegistration => ({
  knownAt: instantOf(draft.knownAt),
  summary: draft.summary.trim(),
  from: instantOf(draft.from),
  to: instantOf(draft.to),
  ...(draft.actorId && { actorId: draft.actorId }),
  ...(draft.resourceType && { resourceType: draft.resourceType }),
})

/** The registration of a breach. The service works out what it reached. */
export default function BreachNewPage() {
  usePageTitle('Registrar una brecha')
  const api = useApi()
  const navigate = useNavigate()
  const actors = useActors()
  const [draft, setDraft] = useState(EMPTY)
  const [asked, setAsked] = useState(false)
  const [sending, setSending] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)
  const problems = problemsOf(draft)
  const error = (key: keyof Draft) => (asked ? problems[key] : undefined)
  const set = (key: keyof Draft) => (event: { target: { value: string } }) => setDraft((previous) => ({ ...previous, [key]: event.target.value }))

  async function send(event: FormEvent) {
    event.preventDefault()
    setAsked(true)
    if (sending || Object.values(problems).some(Boolean)) return
    setSending(true)
    setFailure(null)
    const answer = await registerBreach(api, registrationOf(draft))
    setSending(false)
    if (!answer.ok) return setFailure(answer.failure)
    void navigate(`/audit/breaches/${answer.data.breach.id}`)
  }

  return (
    <>
      <PageHeader title="Registrar una brecha" lead="Indique cuándo se supo, qué pasó y el periodo en que pudo ocurrir. No se puede corregir después, así que revise antes de registrar." />
      <Card className="max-w-2xl p-6">
        <form noValidate onSubmit={(event) => void send(event)} aria-label="Registro de la brecha" className="flex flex-col gap-4">
          <TextField label="Cuándo lo supo la institución" type="datetime-local" value={draft.knownAt} onChange={set('knownAt')} error={error('knownAt')} hint="Desde ese momento corren 24 horas para avisar a los afectados." />
          <TextareaField label="Qué pasó" value={draft.summary} onChange={set('summary')} maxLength={2000} error={error('summary')} hint="Sin nombres ni otros datos personales." />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Inicio del periodo" type="datetime-local" value={draft.from} onChange={set('from')} error={error('from')} />
            <TextField label="Fin del periodo" type="datetime-local" value={draft.to} onChange={set('to')} error={error('to')} />
          </div>
          <SelectField label="Cuenta usada (si se sabe)" value={draft.actorId} onChange={set('actorId')}>
            <option value="">No se sabe</option>
            {actors.users.map((user) => (
              <option key={user.userId} value={user.userId}>
                {user.name}
              </option>
            ))}
          </SelectField>
          <SelectField label="Tipo de dato" value={draft.resourceType} onChange={set('resourceType')}>
            <option value="">Todos</option>
            {Object.entries(RESOURCE_NAMES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </SelectField>
          {failure && <FailureNotice failure={failure} />}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" busy={sending}>
              {sending ? 'Registrando…' : 'Registrar la brecha'}
            </Button>
            <Link to="/audit/breaches" className={buttonStyles('secondary')}>
              Cancelar
            </Link>
          </div>
        </form>
      </Card>
    </>
  )
}
