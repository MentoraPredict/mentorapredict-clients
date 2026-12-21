import { createAdministrativeAccount } from '@mentorapredict/core/identity/api'
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import type { components } from '@/api/contract/identity'
import { SaveActions } from '@/app/SaveActions'
import { Button } from '@/components/atoms/Button'
import { Input } from '@/components/atoms/Input'
import { Alert } from '@/components/molecules/Alert'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { Field } from '@/components/molecules/Field'
import { HiddenTitle } from '@/components/molecules/HiddenTitle'
import { RecordSheet, RecordValue } from '@/components/templates/RecordSheet'

type Account = components['schemas']['LocalAccountResponse']

const LEAD =
  'Cree una cuenta que administra el sistema y no pertenece a una persona registrada. Recibe el rol de administrador y entra con usuario y contraseña, solo donde la instalación lo admite.'

const USERNAME = /^[a-z]+([1-9][0-9]*)?$/

/** A local administrator account without a person (MPC-673). */
export function CreateAdministrativeAccountForm({ intro }: { intro: ReactNode }) {
  const api = useApi()
  const navigate = useNavigate()
  const formId = useId()
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<ApiResult<Account> | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const name = username.trim()
    if (name.length < 3 || name.length > 72 || !USERNAME.test(name)) {
      setError('El usuario tiene de 3 a 72 letras minúsculas sin tildes y, al final, quizá un número.')
      return
    }
    setError('')
    setResult(null)
    setBusy(true)
    setResult(await createAdministrativeAccount(api, { username: name }))
    setBusy(false)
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
          {...(result.failure === 'conflict' && {
            title: 'Ese usuario ya existe',
            body: 'El nombre pertenece a otra cuenta, o esa cuenta ya cambió su contraseña. Elija otro.',
          })}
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
              <Field label="Usuario" htmlFor="new-administrator">
                <RecordValue>
                  <Input
                    id="new-administrator"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={72}
                    required
                  />
                </RecordValue>
              </Field>
            }
            secondary={null}
          />
        </form>
      )}
    </>
  )
}
