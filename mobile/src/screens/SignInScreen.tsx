import type { PasswordSignIn } from '@mentorapredict/core/identity/signIn'
import { INSTITUTION_ROLES, type BaseRole } from '@mentorapredict/core/roles'
import { StatusBar } from 'expo-status-bar'
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useLoginMethods } from '@/auth/useLoginMethods'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { SignInBrand } from '@/components/organisms/SignInBrand'
import { SignInMethods } from '@/components/organisms/SignInMethods'
import { INSTITUTION_NAME } from '@/config'
import { colors, font, radius, space } from '@/theme/tokens'
import { useSessionContext } from '@/workspace/SessionContext'

const PROFILES: readonly BaseRole[][] = [['ADM'], ['DOC'], ['REP'], ['EST'], ['ADM', 'DOC']]
const profileName = (roles: readonly BaseRole[]) => roles.map((role) => INSTITUTION_ROLES[role]).join(' y ')

export function SignInScreen() {
  const { bottom } = useSafeAreaInsets()
  const { services } = useSessionContext()

  return (
    // With "handled", the button works with the first touch while the keyboard is open.
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: bottom + space.xl }} keyboardShouldPersistTaps="handled">
      <StatusBar style="light" />
      <SignInBrand institution={INSTITUTION_NAME} />
      <View style={styles.content}>
        {services.demo ? (
          <TestSignIn demo={services.demo} />
        ) : (
          <View style={styles.panel}>{services.auth ? <RealSignIn /> : <Unconfigured />}</View>
        )}
      </View>
    </ScrollView>
  )
}

function Unconfigured() {
  return (
    <Alert tone="info" title="El ingreso todavía no está disponible" body="Esta versión no tiene configurado el servidor. Use la aplicación web mientras tanto.">
      {__DEV__ && <Text style={styles.note}>Desarrollo: configure mobile/.env como indica mobile/README.md.</Text>}
    </Alert>
  )
}

/** Why nobody is signed in, and what can be done about it. */
function SessionProblem() {
  const { problem, resume, signOut } = useSessionContext()

  return (
    <>
      {problem === 'not-resumed' && (
        <Alert tone="warning" title="No pudimos recuperar su sesión" body="El servidor no responde. Revise su conexión.">
          <Button variant="secondary" label="Reintentar" onPress={() => void resume()} />
        </Alert>
      )}
      {problem === 'expired' && <Alert tone="warning" title="Su sesión ha vencido" body="Ingrese de nuevo para continuar." />}
      {problem === 'unavailable' && <Alert tone="danger" title="El servidor no responde" body="Revise su conexión e intente de nuevo en unos minutos." />}
      {problem === 'failed' && (
        <Alert tone="danger" title="No pudimos ingresar" body="Intente de nuevo. Si el problema continúa, consulte con el administrador de su institución." />
      )}
      {problem === 'no-role' && (
        <Alert tone="warning" title="Su cuenta no tiene un rol en la institución" body="Pida al administrador de su institución que le asigne uno.">
          <Button variant="secondary" label="Cerrar sesión" onPress={() => void signOut()} />
        </Alert>
      )}
    </>
  )
}

function RealSignIn() {
  const { services, busy, signIn, passwordSignIn } = useSessionContext()
  const { loading, failed, methods, retry } = useLoginMethods(services.loadMethods)
  // Only local accounts take a user name and a password today (MPC-657).
  const localIds = methods?.filter((method) => method.kind === 'LOCAL').map((method) => method.id) ?? []
  const password: PasswordSignIn = async (credentials) => (localIds.includes(credentials.methodId) ? passwordSignIn(credentials) : 'unavailable')

  if (busy === 'resuming') {
    return (
      <View style={styles.waiting} accessibilityLiveRegion="polite">
        <ActivityIndicator color={colors.brand} />
        <Text style={styles.note}>Recuperando su sesión…</Text>
      </View>
    )
  }

  return (
    <>
      <SessionProblem />
      {failed && (
        <Alert tone="warning" title="No pudimos consultar las formas de ingreso" body="El servidor no responde. Revise su conexión.">
          <Button variant="secondary" label="Volver a consultar" onPress={retry} />
        </Alert>
      )}
      {loading ? (
        <View style={styles.waiting} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.brand} />
          <Text style={styles.note}>Consultando las formas de ingreso…</Text>
        </View>
      ) : (
        <SignInMethods
          methods={methods ?? []}
          password={localIds.length > 0 ? password : null}
          keycloak={{ open: (methodId) => void signIn({ methodId }), busy: busy === 'signing-in' }}
        />
      )}
    </>
  )
}

function TestSignIn({ demo }: { demo: NonNullable<ReturnType<typeof useSessionContext>['services']['demo']> }) {
  const { signIn } = useSessionContext()
  return (
    <>
      <Card>
        <Alert tone="warning" title="Ingreso de prueba" body="Los datos son inventados y no salen del teléfono." />
        {PROFILES.map((roles) => (
          <Button key={roles.join()} label={`Entrar como ${profileName(roles)}`} onPress={() => void signIn({ roles })} />
        ))}
        <Text style={styles.note}>Identificador de ejemplo para las pantallas de usuarios:</Text>
        <Text style={styles.example} selectable>
          {demo.userId}
        </Text>
      </Card>
      <Card>
        <Text style={styles.section} accessibilityRole="header">
          Vista previa de los métodos de ingreso
        </Text>
        <Text style={styles.note}>Datos ficticios: use docente y Temporal123! para ver el cambio de contraseña. No se envía nada.</Text>
        <SignInMethods
          methods={demo.methods}
          password={async (credentials) => {
            const outcome = await demo.password(credentials)
            if (outcome === 'signed-in') await signIn({ roles: ['DOC'] })
            return outcome
          }}
        />
      </Card>
    </>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  // It rises over the brand, as a card that starts the way in.
  content: { paddingHorizontal: space.lg, marginTop: -space.xl, gap: space.lg },
  panel: { backgroundColor: colors.sheet, borderColor: colors.line, borderWidth: 1, borderTopColor: colors.logoTeal, borderTopWidth: 4, borderRadius: radius.dialog, padding: space.lg, gap: space.lg },
  section: { color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  waiting: { alignItems: 'center', gap: space.md },
  note: { color: colors.inkSoft, fontSize: font.small },
  example: { color: colors.ink, fontSize: font.small },
})
