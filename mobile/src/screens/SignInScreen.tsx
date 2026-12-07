import type { LoginMethod, PasswordSignIn } from '@mentorapredict/core/identity/signIn'
import { INSTITUTION_ROLES, type BaseRole } from '@mentorapredict/core/roles'
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useLoginMethods } from '@/auth/useLoginMethods'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { SignInMethods } from '@/components/organisms/SignInMethods'
import { INSTITUTION_NAME } from '@/config'
import { colors, font, space } from '@/theme/tokens'
import { useSessionContext } from '@/workspace/SessionContext'

const PROFILES: readonly BaseRole[][] = [['ADM'], ['DOC'], ['REP'], ['EST'], ['ADM', 'DOC']]
const profileName = (roles: readonly BaseRole[]) => roles.map((role) => INSTITUTION_ROLES[role]).join(' y ')

/** What the screen offers when the methods of the institution cannot be known, as the web does. */
const KEYCLOAK_ONLY: LoginMethod[] = [{ id: 'keycloak', kind: 'KEYCLOAK', name: 'Keycloak' }]

export function SignInScreen() {
  const { top, bottom } = useSafeAreaInsets()
  const { services } = useSessionContext()

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: top + space.xl, paddingBottom: bottom + space.xl }]}>
      <View>
        <Text style={styles.brand} accessibilityRole="header">
          MentoraPredict
        </Text>
        <Text style={styles.institution}>{INSTITUTION_NAME}</Text>
      </View>
      {services.demo ? (
        <TestSignIn demo={services.demo} />
      ) : services.auth ? (
        <RealSignIn />
      ) : (
        <Alert tone="info" title="El ingreso todavía no está disponible" body="Esta versión no tiene configurado el servidor. Use la aplicación web mientras tanto.">
          {__DEV__ && <Text style={styles.note}>Desarrollo: configure mobile/.env como indica mobile/README.md.</Text>}
        </Alert>
      )}
    </ScrollView>
  )
}

function RealSignIn() {
  const { services, busy, problem, signIn, passwordSignIn, resume, signOut } = useSessionContext()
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
          methods={methods ?? KEYCLOAK_ONLY}
          password={localIds.length > 0 ? password : null}
          keycloak={{ open: () => void signIn(), busy: busy === 'signing-in' }}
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
          <Button key={roles.join()} label={`Entrar como ${profileName(roles)}`} onPress={() => void signIn(roles)} />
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
            if (outcome === 'signed-in') await signIn(['DOC'])
            return outcome
          }}
        />
      </Card>
    </>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: space.lg, gap: space.xl },
  brand: { color: colors.logoNavy, fontSize: font.title, fontWeight: '800' },
  institution: { color: colors.inkSoft, fontSize: font.body },
  section: { color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  waiting: { alignItems: 'center', gap: space.md },
  note: { color: colors.inkSoft, fontSize: font.small },
  example: { color: colors.ink, fontSize: font.small },
})
