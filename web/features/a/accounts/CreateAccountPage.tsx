import { useRef, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import type { components } from '@/api/contract/identity'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { usePageTitle } from '@/pages/usePageTitle'
import { createAccount } from '../identity/api'
import { FailureNotice } from '../identity/FailureNotice'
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

export default function CreateAccountPage() {
  usePageTitle('Crear cuenta')
  const api = useApi()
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
      <PageHeader
        title="Crear cuenta"
        lead="Cree la cuenta de una persona que ya está registrada en su institución."
      />

      {result && !result.ok && (
        <FailureNotice
          failure={result.failure}
          {...FAILURE_TEXTS[result.failure]}
          onRetry={() => lastRequest.current && void send(lastRequest.current)}
          retryLabel="Reintentar la misma solicitud"
        />
      )}

      {result?.ok ? (
        <Alert tone={result.status === 201 ? 'success' : 'info'} focus title={result.status === 201 ? 'Cuenta creada' : 'La cuenta ya existía'}>
          <p>
            {result.status === 201
              ? 'Se registró la solicitud de invitación. Esto no confirma que el correo se haya enviado o entregado.'
              : 'Ya había una cuenta para esa persona con ese correo. No se creó otra.'}
          </p>
          <p>
            Identificador de la cuenta: <span className="font-mono text-sm break-all">{result.data.accountId}</span>
          </p>
          <Button onClick={reset}>Crear otra cuenta</Button>
        </Alert>
      ) : (
        <Card className="max-w-2xl p-6">
          <form noValidate onSubmit={submit} className="flex flex-col gap-5">
            <TextField
              ref={personRef}
              label="Identificador de la persona"
              hint="El UUID de la persona registrada. La búsqueda de personas aún no está disponible."
              error={errors.personId}
              value={personId}
              onChange={(event) => setPersonId(event.target.value)}
              readOnly={sending}
              autoComplete="off"
              spellCheck={false}
              required
            />
            <TextField
              ref={emailRef}
              label="Correo electrónico"
              hint="Se registrará una solicitud de invitación para este correo."
              error={errors.email}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              readOnly={sending}
              autoComplete="off"
              maxLength={254}
              required
            />
            <div className="flex flex-wrap gap-3">
              <Button type="submit" busy={sending}>
                {sending ? 'Creando…' : 'Crear cuenta'}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </>
  )
}
