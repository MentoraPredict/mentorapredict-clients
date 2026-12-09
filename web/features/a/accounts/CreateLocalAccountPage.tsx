import { createLocalAccount } from '@mentorapredict/core/identity/api'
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
import { FailureNotice } from '../identity/FailureNotice'
import { isUuid } from '../identity/validation'

type Account = components['schemas']['LocalAccountResponse']

export default function CreateLocalAccountPage() {
  usePageTitle('Crear cuenta local')
  const api = useApi()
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

  return <>
    <PageHeader title="Crear cuenta local" lead="Cree una cuenta para una persona registrada en su institución." />
    {error && <Alert tone="danger" title="Revise los datos" focus><p>{error}</p></Alert>}
    {result && !result.ok && <FailureNotice failure={result.failure} {...(result.failure === 'not-found' ? { title: 'Persona no encontrada', body: 'No se encontró la persona en su institución.' } : result.failure === 'conflict' ? { title: 'No se puede emitir otra contraseña', body: 'La persona ya eligió su contraseña.' } : {})} />}
    {result?.ok ? <Alert tone="success" focus title={result.status === 201 ? 'Cuenta creada' : 'Nueva contraseña temporal'}>
      <p>Esta contraseña se muestra una sola vez. Entréguela por un medio seguro.</p>
      <p>Usuario: <strong>{result.data.username}</strong></p>
      <p>Contraseña temporal: <strong>{result.data.temporaryPassword}</strong></p>
      <Button variant="secondary" onClick={() => void navigator.clipboard.writeText(result.data.temporaryPassword).then(() => setCopied(true), () => setCopied(false))}>Copiar contraseña</Button>
      {copied && <p role="status">Contraseña copiada.</p>}
      <Button onClick={reset}>Crear otra cuenta</Button>
    </Alert> : <Card className="max-w-2xl p-6">
      <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
        <TextField ref={first} label="Identificador de la persona" value={personId} onChange={(event) => setPersonId(event.target.value)} required />
        <TextField label="Primer nombre" value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={60} required />
        <TextField label="Segundo nombre" value={secondName} onChange={(event) => setSecondName(event.target.value)} maxLength={60} />
        <TextField label="Primer apellido" value={surname} onChange={(event) => setSurname(event.target.value)} maxLength={60} required />
        <Button type="submit" busy={busy}>Crear cuenta local</Button>
      </form>
    </Card>}
  </>
}
