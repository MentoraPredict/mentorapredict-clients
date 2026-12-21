import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useApi } from '@/api/apiContext'
import { SaveActions } from '@/app/SaveActions'
import type { ApiResult } from '@/api/client'
import type { components } from '@/api/contract/identity'
import { Button } from '@/components/atoms/Button'
import { Input } from '@/components/atoms/Input'
import { Alert } from '@/components/molecules/Alert'
import { Field } from '@/components/molecules/Field'
import { HiddenTitle } from '@/components/molecules/HiddenTitle'
import { RecordSheet, RecordValue } from '@/components/templates/RecordSheet'
import { createAccount } from '../identity/api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { isEmail, isUuid } from '../identity/validation'

type Request = components['schemas']['CreateAccountRequest']
type Result = ApiResult<components['schemas']['AccountResponse']>

const FAILURE_TEXTS: Partial<Record<string, { title: string; body: string }>> = {
  invalid: { title: 'Datos inválidos', body: 'Revise el identificador de la persona y el correo electrónico.' },
  'not-found': {
    title: 'Persona no encontrada',
    body: 'No hay una persona con ese identificador en su institución. Si se registró hace poco, intente más tarde.',
  },
  conflict: {
    title: 'Conflicto con una cuenta existente',
    body: 'La persona o el correo ya están vinculados a otra cuenta. Revise los datos antes de enviarlos.',
  },
  unavailable: {
    title: 'Servicio no disponible',
    body: 'No se pudo completar la operación. Puede reintentar la misma solicitud sin duplicar la cuenta.',
  },
}

const LEAD =
  'Cree la cuenta de una persona que ya está registrada en su institución. Recibe una invitación por correo para crear su acceso: solo se registra la solicitud para ese correo. El identificador es el UUID de la persona registrada; la búsqueda de personas aún no está disponible.'

/** What the service answered to a request that it accepted. */
function CreatedNotice({ status, accountId, onReset }: { status: number; accountId: string; onReset: () => void }) {
  const created = status === 201
  return (
    <>
      <HiddenTitle>Nuevo usuario</HiddenTitle>
      <Alert tone={created ? 'success' : 'info'} focus title={created ? 'Cuenta creada' : 'La cuenta ya existía'}>
        <p>
          {created
            ? 'Se registró la solicitud de invitación. Esto no confirma que el correo se haya enviado o entregado.'
            : 'Ya había una cuenta para esa persona con ese correo. No se creó otra.'}
        </p>
        <p>
          Identificador de la cuenta: <span className="font-mono text-sm break-all">{accountId}</span>
        </p>
        <Button onClick={onReset}>Crear otra cuenta</Button>
      </Alert>
    </>
  )
}

/**
 * Account for a person already registered, who receives an invitation by e-mail. It is the sheet of the users:
 * a title with its "?", one card with the fields in two columns, and `intro` above them (the kind of account).
 */
export function CreateAccountForm({ intro }: { intro: ReactNode }) {
  const api = useApi()
  const navigate = useNavigate()
  const formId = useId()
  const [personId, setPersonId] = useState('')
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<{ personId?: string; email?: string }>({})
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const lastRequest = useRef<Request | null>(null)
  const personRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  const send = async (request: Request) => {
    lastRequest.current = request
    setSending(true)
    setResult(null)
    setResult(await createAccount(api, request))
    setSending(false)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (sending) return
    const request = { personId: personId.trim(), email: email.trim() }
    const next = {
      personId: isUuid(request.personId) ? undefined : 'Escriba un identificador con el formato UUID.',
      email: isEmail(request.email) ? undefined : 'Escriba un correo electrónico válido.',
    }
    setErrors(next)
    if (next.personId) return personRef.current?.focus()
    if (next.email) return emailRef.current?.focus()
    void send(request)
  }

  const reset = () => {
    setPersonId('')
    setEmail('')
    setResult(null)
  }

  return (
    <>
      {result && !result.ok && (
        <FailureNotice
          failure={result.failure}
          {...FAILURE_TEXTS[result.failure]}
          onRetry={() => lastRequest.current && void send(lastRequest.current)}
          retryLabel="Reintentar la misma solicitud"
        />
      )}

      {result?.ok ? (
        <CreatedNotice status={result.status} accountId={result.data.accountId} onReset={reset} />
      ) : (
        <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-4">
          <SaveActions dirty form={formId} sending={sending} onDiscard={() => void navigate('/users')} />
          <RecordSheet
            title="Nuevo usuario"
            lead={LEAD}
            intro={intro}
            fields={
              <Field label="Identificador de la persona" htmlFor="new-person">
                <RecordValue>
                  <Input
                    id="new-person"
                    ref={personRef}
                    value={personId}
                    onChange={(event) => setPersonId(event.target.value)}
                    readOnly={sending}
                    autoComplete="off"
                    spellCheck={false}
                    required
                    {...(errors.personId ? { 'aria-invalid': true, 'aria-describedby': 'new-person-error' } : {})}
                  />
                  {errors.personId && (
                    <p id="new-person-error" className="w-full text-sm font-semibold text-danger">
                      {errors.personId}
                    </p>
                  )}
                </RecordValue>
              </Field>
            }
            secondary={
              <Field label="Correo electrónico" htmlFor="new-email">
                <RecordValue>
                  <Input
                    id="new-email"
                    ref={emailRef}
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    readOnly={sending}
                    autoComplete="off"
                    maxLength={254}
                    required
                    {...(errors.email ? { 'aria-invalid': true, 'aria-describedby': 'new-email-error' } : {})}
                  />
                  {errors.email && (
                    <p id="new-email-error" className="w-full text-sm font-semibold text-danger">
                      {errors.email}
                    </p>
                  )}
                </RecordValue>
              </Field>
            }
          />
        </form>
      )}
    </>
  )
}
