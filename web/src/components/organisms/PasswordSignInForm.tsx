import { validateNewPassword } from '@mentorapredict/core/identity/password'
import type { LoginMethod, PasswordSignIn, PasswordSignInOutcome } from '@mentorapredict/core/identity/signIn'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { TextField } from '@/components/molecules/TextField'
import { messages } from '@/i18n/es-EC'

interface PasswordSignInFormProps {
  /** The active methods that use a user name and a password. At least one. */
  methods: LoginMethod[]
  submit: PasswordSignIn | null
}

type Failed = Exclude<PasswordSignInOutcome, 'signed-in'>

export function PasswordSignInForm({ methods, submit }: PasswordSignInFormProps) {
  const text = messages.signIn
  const [methodId, setMethodId] = useState(methods[0]!.id)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [temporary, setTemporary] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [visible, setVisible] = useState(false)
  const [asked, setAsked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<Failed | null>(null)

  async function send(event: FormEvent) {
    event.preventDefault()
    if (!submit || busy) return
    setAsked(true)
    setFailure(null)
    if (!username.trim() || (!temporary && !password)) return
    if (temporary && !validateNewPassword(username.trim(), temporary, newPassword, confirmation)) {
      setFailure('invalid-password')
      return
    }
    setBusy(true)
    const submitted = temporary ?? password
    setPassword('')
    const outcome = await submit({ methodId, username: username.trim(), password: submitted, ...(temporary && { newPassword }) }).catch(
      (): PasswordSignInOutcome => 'unavailable',
    )
    setNewPassword('')
    setConfirmation('')
    setVisible(false)
    setAsked(false)
    setBusy(false)
    if (outcome === 'temporary-password' && !temporary) setTemporary(submitted)
    else if (outcome !== 'invalid-password') setTemporary(null)
    if (outcome !== 'signed-in') setFailure(outcome)
  }

  return (
    // With "post", the password never reaches the address, not even if the script failed.
    <form method="post" noValidate onSubmit={(event) => void send(event)} className="flex w-full flex-col gap-4">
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
      {!temporary && methods.length > 1 && (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-semibold">{text.accountType}</legend>
          {methods.map((method) => (
            <label
              key={method.id}
              className="flex min-h-11 items-center gap-2 rounded-control border border-control px-3 text-sm has-checked:border-brand has-checked:bg-brand-soft has-checked:font-semibold"
            >
              <input
                type="radio"
                name="method"
                value={method.id}
                checked={method.id === methodId}
                onChange={() => setMethodId(method.id)}
              />
              {method.name}
            </label>
          ))}
        </fieldset>
      )}
      {!temporary && <TextField
        label={text.username}
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        error={asked && !username.trim() ? text.usernameRequired : undefined}
        disabled={!submit}
      />}
      {!temporary && <TextField
        label={text.password}
        name="password"
        type={visible ? 'text' : 'password'}
        autoComplete="current-password"
        autoCapitalize="none"
        spellCheck={false}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={asked && !password ? text.passwordRequired : undefined}
        disabled={!submit}
      />}
      {temporary && <>
        <TextField label="Nueva contraseña" hint="De 8 a 128 caracteres y sin su nombre de usuario." type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} maxLength={128} />
        <TextField label="Confirme la nueva contraseña" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} maxLength={128} />
        <Button type="button" variant="secondary" onClick={() => { setTemporary(null); setNewPassword(''); setConfirmation(''); setFailure(null) }}>Cancelar</Button>
      </>}
      {!temporary && <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} disabled={!submit} />
        {text.reveal}
      </label>}
      <Button type="submit" className="w-full" busy={busy} disabled={!submit}>
        {text.submit}
      </Button>
    </form>
  )
}
