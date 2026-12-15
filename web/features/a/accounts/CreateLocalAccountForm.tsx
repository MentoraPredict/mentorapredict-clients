import { createLocalAccount } from '@mentorapredict/core/identity/api'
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
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { isUuid } from '../identity/validation'

type Account = components['schemas']['LocalAccountResponse']

const LEAD =
  'Cree la cuenta de una persona que ya está registrada en su institución. La cuenta local tiene un usuario y una contraseña temporal que usted entrega. El identificador es el UUID de la persona registrada.'

/**
 * Account with user name and temporary password, for a person already registered. It is the sheet of the users:
 * a title with its "?", one card with the fields in two columns, and `intro` above them (the kind of account).
 */
export function CreateLocalAccountForm({ intro }: { intro: ReactNode }) {
  const api = useApi()
  const navigate = useNavigate()
  const formId = useId()
  const [personId, setPersonId] = useState('')
  const [firstName, setFirstName] = useState('')
  const [secondName, setSecondName] = useState('')
  const [surname, setSurname] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<ApiResult<Account> | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const first = useRef<HTMLInputElement>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const request = { personId: personId.trim(), firstName: firstName.trim(), secondName: secondName.trim(), surname: surname.trim() }
    if (!isUuid(request.personId) || !request.firstName || !request.surname || request.firstName.length > 60 || request.secondName.length > 60 || request.surname.length > 60) {
      setError('Revise el UUID y los nombres: el primer nombre y el apellido son obligatorios y cada nombre admite hasta 60 caracteres.')
      first.current?.focus()
      return
    }
    setError('')
    setResult(null)
    setBusy(true)
    const answer = await createLocalAccount(api, request)
    setResult(answer)
    setBusy(false)
  }

  function reset() {
    setResult(null)
    setPersonId('')
    setFirstName('')
    setSecondName('')
    setSurname('')
    setCopied(false)
  }

  return (
    <>
      {error && (
        <Alert tone="danger" title="Revise los datos" focus>
          <p>{error}</p>
        </Alert>
      )}
      {result && !result.ok && (
        <FailureNotice
          failure={result.failure}
          {...(result.failure === 'not-found'
            ? { title: 'Persona no encontrada', body: 'No se encontró la persona en su institución.' }
            : result.failure === 'conflict'
              ? { title: 'No se puede emitir otra contraseña', body: 'La persona ya eligió su contraseña.' }
              : {})}
        />
      )}
      {result?.ok ? (
        <>
          <HiddenTitle>Nuevo usuario</HiddenTitle>
          <Alert tone="success" focus title={result.status === 201 ? 'Cuenta creada' : 'Nueva contraseña temporal'}>
            <p>Esta contraseña se muestra una sola vez. Entréguela por un medio seguro.</p>
            <p>
              Usuario: <strong>{result.data.username}</strong>
            </p>
            <p>
              Contraseña temporal: <strong>{result.data.temporaryPassword}</strong>
            </p>
            <Button
              variant="secondary"
              onClick={() => void navigator.clipboard.writeText(result.data.temporaryPassword).then(() => setCopied(true), () => setCopied(false))}
            >
              Copiar contraseña
            </Button>
            {copied && <p role="status">Contraseña copiada.</p>}
            <Button onClick={reset}>Crear otra cuenta</Button>
          </Alert>
        </>
      ) : (
        <form id={formId} noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
          <SaveActions dirty form={formId} sending={busy} onDiscard={() => void navigate('/users')} />
          <RecordSheet
            title="Nuevo usuario"
            lead={LEAD}
            intro={intro}
            fields={
              <>
                <Field label="Identificador de la persona" htmlFor="new-person">
                  <RecordValue>
                    <Input id="new-person" ref={first} value={personId} onChange={(event) => setPersonId(event.target.value)} autoComplete="off" spellCheck={false} required />
                  </RecordValue>
                </Field>
                <Field label="Primer nombre" htmlFor="new-first-name">
                  <RecordValue>
                    <Input id="new-first-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={60} required />
                  </RecordValue>
                </Field>
              </>
            }
            secondary={
              <>
                <Field label="Segundo nombre" htmlFor="new-second-name">
                  <RecordValue>
                    <Input id="new-second-name" value={secondName} onChange={(event) => setSecondName(event.target.value)} maxLength={60} />
                  </RecordValue>
                </Field>
                <Field label="Primer apellido" htmlFor="new-surname">
                  <RecordValue>
                    <Input id="new-surname" value={surname} onChange={(event) => setSurname(event.target.value)} maxLength={60} required />
                  </RecordValue>
                </Field>
              </>
            }
          />
        </form>
      )}
    </>
  )
}
