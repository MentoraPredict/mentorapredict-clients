import { validateNewPassword } from '@mentorapredict/core/identity/password'
import { planSignIn, type LoginMethod, type PasswordSignIn, type PasswordSignInOutcome } from '@mentorapredict/core/identity/signIn'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { TextField } from '@/components/molecules/TextField'
import { colors, font, radius, space, TOUCH } from '@/theme/tokens'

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
 * Local accounts and Active Directory are typed inside the application. The other providers open a
 * window of the browser: today only Keycloak can (MPC-659).
 */
export function SignInMethods({ methods, password, keycloak }: SignInMethodsProps) {
  const plan = planSignIn(methods)
  const onlyKeycloak = methods.length === 1 && methods[0]!.kind === 'KEYCLOAK'
  const [pending, setPending] = useState<string | null>(null)

  const buttons = plan.redirects.length > 0 && (
    <View style={styles.group} key="buttons">
      {plan.redirects.map((method) => (
        <Button
          key={method.id}
          label={onlyKeycloak ? 'Iniciar sesión' : `Continuar con ${method.name}`}
          variant={onlyKeycloak ? 'primary' : 'secondary'}
          busy={method.kind === 'KEYCLOAK' && keycloak?.busy}
          onPress={() => {
            // identity-service cannot start the redirect of the other providers yet (MPC-612).
            if (method.kind !== 'KEYCLOAK' || !keycloak) return setPending(method.name)
            setPending(null)
            keycloak.open(method.id)
          }}
        />
      ))}
      {pending !== null && (
        <Alert tone="info" title={`El ingreso con ${pending} todavía no está disponible`} body="Cuando exista, se abrirá una ventana del navegador." />
      )}
    </View>
  )
  const form = plan.passwords.length > 0 && <PasswordForm key="form" methods={plan.passwords} submit={password} />

  return (
    <View style={styles.content}>
      {plan.passwordFirst ? form : buttons}
      {buttons && form && <Text style={styles.divider}>{plan.passwordFirst ? 'o continúe con' : 'o con usuario y contraseña'}</Text>}
      {plan.passwordFirst ? buttons : form}
    </View>
  )
}

function PasswordForm({ methods, submit }: { methods: LoginMethod[]; submit: PasswordSignIn | null }) {
  const [methodId, setMethodId] = useState(methods[0]!.id)
  const [username, setUsername] = useState('')
  const [secret, setSecret] = useState('')
  const [temporary, setTemporary] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [visible, setVisible] = useState(false)
  const [asked, setAsked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<keyof typeof FAILURES | null>(null)

  async function send() {
    if (!submit || busy) return
    setAsked(true)
    setFailure(null)
    if (!username.trim() || (!temporary && !secret)) return
    if (temporary && !validateNewPassword(username.trim(), temporary, newPassword, confirmation)) {
      setFailure('invalid-password')
      return
    }
    setBusy(true)
    const submitted = temporary ?? secret
    setSecret('')
    const outcome = await submit({ methodId, username: username.trim(), password: submitted, ...(temporary && { newPassword }) }).catch((): PasswordSignInOutcome => 'unavailable')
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
    <View style={styles.group}>
      {!submit && <Alert tone="info" title="El ingreso con usuario y contraseña todavía no está disponible" body="Consulte con el administrador de su institución." />}
      {failure && <Alert tone={failure === 'temporary-password' ? 'info' : 'danger'} title={FAILURES[failure].title} body={FAILURES[failure].body} />}
      {!temporary && methods.length > 1 && (
        <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel="Tipo de cuenta">
          <Text style={styles.label}>Tipo de cuenta</Text>
          {methods.map((method) => {
            const chosen = method.id === methodId
            return (
              <Pressable
                key={method.id}
                accessibilityRole="radio"
                accessibilityLabel={method.name}
                accessibilityState={{ checked: chosen }}
                onPress={() => setMethodId(method.id)}
                style={[styles.choice, chosen && styles.chosen]}
              >
                <View style={[styles.dot, chosen && styles.dotChosen]} />
                <Text style={styles.choiceText}>{method.name}</Text>
              </Pressable>
            )
          })}
        </View>
      )}
      {!temporary && <TextField
        label="Usuario"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        editable={submit !== null}
        error={asked && !username.trim() ? 'Escriba su usuario.' : undefined}
      />}
      {!temporary && <TextField
        label="Contraseña"
        value={secret}
        onChangeText={setSecret}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        textContentType="password"
        editable={submit !== null}
        error={asked && !secret ? 'Escriba su contraseña.' : undefined}
      />}
      {temporary && <>
        <TextField label="Nueva contraseña" hint="De 8 a 128 caracteres y sin su nombre de usuario." secureTextEntry autoCapitalize="none" autoComplete="new-password" maxLength={128} value={newPassword} onChangeText={setNewPassword} />
        <TextField label="Confirme la nueva contraseña" secureTextEntry autoCapitalize="none" autoComplete="new-password" maxLength={128} value={confirmation} onChangeText={setConfirmation} />
        <Button label="Cancelar" variant="secondary" onPress={() => { setTemporary(null); setNewPassword(''); setConfirmation(''); setFailure(null) }} />
      </>}
      {!temporary && <Button label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} variant="secondary" disabled={!submit} onPress={() => setVisible((shown) => !shown)} />}
      <Button label="Ingresar" busy={busy} disabled={!submit} onPress={() => void send()} />
    </View>
  )
}

const styles = StyleSheet.create({
  content: { gap: space.lg },
  group: { gap: space.md },
  divider: { color: colors.inkSoft, fontSize: font.small, textAlign: 'center' },
  label: { color: colors.ink, fontSize: font.body, fontWeight: '600' },
  choices: { gap: space.sm },
  choice: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, borderWidth: 1, borderColor: colors.control, borderRadius: radius.control, backgroundColor: colors.sheet },
  chosen: { borderColor: colors.brand, borderWidth: 2, backgroundColor: colors.brandSoft },
  dot: { width: 16, height: 16, borderRadius: radius.full, borderWidth: 2, borderColor: colors.control },
  dotChosen: { borderColor: colors.brand, borderWidth: 5 },
  choiceText: { color: colors.ink, fontSize: font.body },
})
