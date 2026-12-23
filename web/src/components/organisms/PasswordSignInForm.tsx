import { validateNewPassword } from '@mentorapredict/core/identity/password'
import type { LoginMethod, PasswordSignIn, PasswordSignInOutcome } from '@mentorapredict/core/identity/signIn'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { TextField } from '@/components/molecules/TextField'
import { messages } from '@/i18n/es-EC'

interface PasswordSignInFormProps {
  /** The method the user name and the password belong to. */
  method: LoginMethod
  /** The person has just chosen this method: the user name takes the focus. */
  focus: boolean
  submit: PasswordSignIn | null
}

type Failed = Exclude<PasswordSignInOutcome, 'signed-in'>

interface NewPasswordProps {
  value: string
  onChange: (value: string) => void
  confirmation: string
  onConfirm: (value: string) => void
  onCancel: () => void
}

/** The two fields that replace a temporary password. */
function NewPassword({ value, onChange, confirmation, onConfirm, onCancel }: NewPasswordProps) {
  return (
    <>
      <TextField label="Nueva contraseña" hint="De 8 a 128 caracteres y sin su nombre de usuario." type="password" autoComplete="new-password" value={value} onChange={(event) => onChange(event.target.value)} maxLength={128} />
      <TextField label="Confirme la nueva contraseña" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => onConfirm(event.target.value)} maxLength={128} />
      <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
    </>
  )
}

/** The complaint of a required field, once the person tried to send it empty. */
const missing = (asked: boolean, value: string, complaint: string) => (asked && !value ? complaint : undefined)

export function PasswordSignInForm({ method, focus, submit }: PasswordSignInFormProps) {
  const text = messages.signIn
  const form = useRef<HTMLFormElement>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [temporary, setTemporary] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [visible, setVisible] = useState(false)
  const [asked, setAsked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<Failed | null>(null)

  useEffect(() => {
    if (focus) form.current?.querySelector('input')?.focus()
  }, [focus])

  /** Whether what was typed can be sent. A new password that breaks the rules says so. */
  function ready() {
    if (!username.trim() || (!temporary && !password)) return false
    if (!temporary || validateNewPassword(username.trim(), temporary, newPassword, confirmation)) return true
    setFailure('invalid-password')
    return false
  }

  /** A temporary password is kept while the new one is refused. */
  function settle(outcome: PasswordSignInOutcome, submitted: string) {
    setNewPassword('')
    setConfirmation('')
    setVisible(false)
    setAsked(false)
    setBusy(false)
    if (outcome === 'temporary-password' && !temporary) setTemporary(submitted)
    else if (outcome !== 'invalid-password') setTemporary(null)
    if (outcome !== 'signed-in') setFailure(outcome)
  }

  async function send(event: FormEvent) {
    event.preventDefault()
    if (!submit || busy) return
    setAsked(true)
    setFailure(null)
    if (!ready()) return
    // The password is cleared while the request runs: that is not a missing field.
    setAsked(false)
    setBusy(true)
    const submitted = temporary ?? password
    setPassword('')
    const request = { methodId: method.id, username: username.trim(), password: submitted, ...(temporary && { newPassword }) }
    settle(await submit(request).catch((): PasswordSignInOutcome => 'unavailable'), submitted)
  }

  function cancel() {
    setTemporary(null)
    setNewPassword('')
    setConfirmation('')
    setFailure(null)
  }

  return (
    // With "post", the password never reaches the address, not even if the script failed.
    <form ref={form} method="post" noValidate onSubmit={(event) => void send(event)} className="flex w-full flex-col gap-4">
      {!submit && (
        <Alert tone="info" title={text.passwordPending.title}>
          <p>{text.passwordPending.body}</p>
        </Alert>
      )}
      {failure && (
        <Alert tone={failure === 'temporary-password' ? 'info' : 'danger'} title={text[failure].title} focus>
          <p>{text[failure].body}</p>
        </Alert>
      )}
      {temporary ? (
        <NewPassword value={newPassword} onChange={setNewPassword} confirmation={confirmation} onConfirm={setConfirmation} onCancel={cancel} />
      ) : (
        <>
          <TextField
            label={text.username}
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            error={missing(asked, username.trim(), text.usernameRequired)}
            disabled={!submit}
          />
          <TextField
            label={text.password}
            name="password"
            type={visible ? 'text' : 'password'}
            autoComplete="current-password"
            autoCapitalize="none"
            spellCheck={false}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={missing(asked, password, text.passwordRequired)}
            disabled={!submit}
          />
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} disabled={!submit} />
            {text.reveal}
          </label>
        </>
      )}
      <Button type="submit" className="w-full" busy={busy} disabled={!submit}>
        {text.submit}
      </Button>
    </form>
  )
}
