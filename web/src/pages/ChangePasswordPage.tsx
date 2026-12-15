import { changePassword } from '@mentorapredict/core/identity/api'
import { validateNewPassword } from '@mentorapredict/core/identity/password'
import { useRef, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { Failure } from '@/api/client'
import { useWorkspace } from '@/app/workspaceContext'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { messages } from '@/i18n/es-EC'
import { usePageTitle } from '@/pages/usePageTitle'

export function ChangePasswordPage() {
  const text = messages.changePassword
  const { claims } = useWorkspace()
  const api = useApi()
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [failure, setFailure] = useState<Failure | null>(null)
  const [success, setSuccess] = useState(false)
  const [busy, setBusy] = useState(false)
  const currentRef = useRef<HTMLInputElement>(null)
  usePageTitle(text.title)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setError('')
    setFailure(null)
    setSuccess(false)
    if (!current || !validateNewPassword('', current, password, confirmation)) {
      setError(text.invalid)
      currentRef.current?.focus()
      return
    }
    setBusy(true)
    const result = await changePassword(api, { currentPassword: current, newPassword: password })
    setCurrent('')
    setPassword('')
    setConfirmation('')
    setBusy(false)
    if (result.ok) setSuccess(true)
    else setFailure(result.failure)
  }

  if (claims.idp !== 'propio') return <Alert tone="warning" title={text.denied} focus><p>{text.localOnly}</p></Alert>
  return (
    <>
      <PageHeader title={text.title} />
      {success && <Alert tone="success" title={text.changed} focus><p>{text.changedBody}</p></Alert>}
      {failure && <Alert tone="danger" title={failure === 'unauthenticated' ? text.expired : text.failed} focus><p>{failure === 'forbidden' ? text.forbidden : failure === 'unprocessable' ? text.rules : failure === 'unauthenticated' ? text.signInAgain : text.tryAgain}</p></Alert>}
      {error && <Alert tone="danger" title={text.review} focus><p>{error}</p></Alert>}
      <Card className="max-w-2xl p-6">
        <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
          <TextField ref={currentRef} label={text.current} type="password" autoComplete="current-password" value={current} onChange={(event) => setCurrent(event.target.value)} required />
          <TextField label={text.newPassword} hint={text.hint} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} maxLength={128} required />
          <TextField label={text.confirmation} type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} maxLength={128} required />
          <Button type="submit" busy={busy}>{text.title}</Button>
        </form>
      </Card>
    </>
  )
}
