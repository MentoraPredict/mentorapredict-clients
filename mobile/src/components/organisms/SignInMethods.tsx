import { validateNewPassword } from '@mentorapredict/core/identity/password'
import { usesPassword, type LoginMethod, type PasswordSignIn, type PasswordSignInOutcome } from '@mentorapredict/core/identity/signIn'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { TextField } from '@/components/molecules/TextField'
import { space } from '@/theme/tokens'

interface SignInMethodsProps {
  /** The active methods of the institution, in the order of the server. */
  methods: LoginMethod[]
  /** Null when the institution has no method that takes a user name and a password here. */
  password: PasswordSignIn | null
  /** Opens the sign-in of Keycloak. Without it, its button only says that it is not available. */
  keycloak?: { open: (methodId: string) => void; busy: boolean }
}

const FAILURES = {
  rejected: { title: 'No pudimos ingresar', body: 'Revise su usuario y contraseña. Si el problema continúa, consulte con el administrador de su institución.' },
  unavailable: { title: 'El servicio no está disponible', body: 'Intente de nuevo en unos minutos.' },
  'temporary-password': { title: 'Cambie su contraseña temporal', body: 'Elija una contraseña nueva para continuar.' },
  'invalid-password': { title: 'Contraseña no válida', body: 'Elija una contraseña diferente que cumpla las reglas.' },
  'rate-limited': { title: 'Demasiados intentos', body: 'Espere unos minutos e intente de nuevo.' },
} as const

/**
 * With more than one method, the person chooses first. Local accounts and Active Directory are typed
 * inside the application. The other providers open a window of the browser: today only Keycloak can
 * (MPC-659).
 */
export function SignInMethods({ methods, password, keycloak }: SignInMethodsProps) {
  const [pending, setPending] = useState<string | null>(null)
  /** The method with a password the person chose among several. */
  const [chosen, setChosen] = useState<string | null>(null)
  const only = methods.length === 1 ? methods[0]! : null
  /** The method whose form is on screen. */
  const typed = methods.find((method) => usesPassword(method) && method.id === (only?.id ?? chosen))

  const open = (method: LoginMethod) => {
    setPending(null)
    if (usesPassword(method)) return setChosen(method.id)
    // identity-service cannot start the redirect of the other providers yet (MPC-612).
    if (method.kind !== 'KEYCLOAK' || !keycloak) return setPending(method.name)
    keycloak.open(method.id)
  }

  const label = (method: LoginMethod) => {
    if (only?.kind === 'KEYCLOAK') return 'Iniciar sesión'
    return method.kind === 'LOCAL' ? 'Ingresar con usuario y contraseña' : `Ingresar con ${method.name}`
  }

  if (typed) {
    return (
      <View style={styles.group}>
        <PasswordForm key={typed.id} method={typed} focus={!only} submit={password} />
        {!only && <Button label="Elegir otro método" variant="secondary" onPress={() => setChosen(null)} />}
      </View>
    )
  }

  return (
    <View style={styles.group}>
      {methods.map((method, index) => (
        <Button
          key={method.id}
          label={label(method)}
          variant={index === 0 ? 'primary' : 'secondary'}
          busy={method.kind === 'KEYCLOAK' && keycloak?.busy}
          onPress={() => open(method)}
        />
      ))}
      {pending !== null && (
        <Alert tone="info" title={`El ingreso con ${pending} todavía no está disponible`} body="Cuando exista, se abrirá una ventana del navegador." />
      )}
    </View>
  )
}

/** The complaint of a required field, once the person tried to send it empty. */
const missing = (asked: boolean, value: string, complaint: string) => (asked && !value ? complaint : undefined)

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
      <TextField label="Nueva contraseña" hint="De 8 a 128 caracteres y sin su nombre de usuario." secureTextEntry autoCapitalize="none" autoComplete="new-password" maxLength={128} value={value} onChangeText={onChange} />
      <TextField label="Confirme la nueva contraseña" secureTextEntry autoCapitalize="none" autoComplete="new-password" maxLength={128} value={confirmation} onChangeText={onConfirm} />
      <Button label="Cancelar" variant="secondary" onPress={onCancel} />
    </>
  )
}

function PasswordForm({ method, focus, submit }: { method: LoginMethod; focus: boolean; submit: PasswordSignIn | null }) {
  const [username, setUsername] = useState('')
  const [secret, setSecret] = useState('')
  const [temporary, setTemporary] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [visible, setVisible] = useState(false)
  const [asked, setAsked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<keyof typeof FAILURES | null>(null)

  /** Whether what was typed can be sent. A new password that breaks the rules says so. */
  function ready() {
    if (!username.trim() || (!temporary && !secret)) return false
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

  async function send() {
    if (!submit || busy) return
    setAsked(true)
    setFailure(null)
    if (!ready()) return
    // The password is cleared while the request runs: that is not a missing field.
    setAsked(false)
    setBusy(true)
    const submitted = temporary ?? secret
    setSecret('')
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
    <View style={styles.group}>
      {!submit && <Alert tone="info" title="El ingreso con usuario y contraseña todavía no está disponible" body="Consulte con el administrador de su institución." />}
      {failure && <Alert tone={failure === 'temporary-password' ? 'info' : 'danger'} title={FAILURES[failure].title} body={FAILURES[failure].body} />}
      {temporary ? (
        <NewPassword value={newPassword} onChange={setNewPassword} confirmation={confirmation} onConfirm={setConfirmation} onCancel={cancel} />
      ) : (
        <>
          <TextField
            label="Usuario"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            autoFocus={focus}
            textContentType="username"
            editable={submit !== null}
            error={missing(asked, username.trim(), 'Escriba su usuario.')}
          />
          <TextField
            label="Contraseña"
            value={secret}
            onChangeText={setSecret}
            secureTextEntry={!visible}
            onToggleSecret={() => setVisible((shown) => !shown)}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            editable={submit !== null}
            error={missing(asked, secret, 'Escriba su contraseña.')}
          />
        </>
      )}
      <Button label="Ingresar" busy={busy} disabled={!submit} onPress={() => void send()} />
    </View>
  )
}

const styles = StyleSheet.create({
  group: { gap: space.md },
})
