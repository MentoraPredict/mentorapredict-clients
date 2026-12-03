import { INSTITUTION_ROLES, type BaseRole } from '@mentorapredict/core/roles'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { SignInMethods } from '@/components/organisms/SignInMethods'
import { INSTITUTION_NAME } from '@/config'
import { colors, font, space } from '@/theme/tokens'
import { useSessionContext } from '@/workspace/SessionContext'

const PROFILES: readonly BaseRole[][] = [['ADM'], ['DOC'], ['REP'], ['EST'], ['ADM', 'DOC']]
const profileName = (roles: readonly BaseRole[]) => roles.map((role) => INSTITUTION_ROLES[role]).join(' y ')

export function SignInScreen() {
  const { top, bottom } = useSafeAreaInsets()
  const { services, signIn } = useSessionContext()

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: top + space.xl, paddingBottom: bottom + space.xl }]}>
      <View>
        <Text style={styles.brand} accessibilityRole="header">
          MentoraPredict
        </Text>
        <Text style={styles.institution}>{INSTITUTION_NAME}</Text>
      </View>
      {services.demo ? (
        <>
          <Card>
            <Alert
              tone="warning"
              title="Ingreso de prueba"
              body="El ingreso real todavía no está disponible en la app. Los datos son inventados y no salen del teléfono."
            />
            {PROFILES.map((roles) => (
              <Button key={roles.join()} label={`Entrar como ${profileName(roles)}`} onPress={() => void signIn(roles)} />
            ))}
            <Text style={styles.note}>Identificador de ejemplo para las pantallas de usuarios:</Text>
            <Text style={styles.example} selectable>
              {services.demo.userId}
            </Text>
          </Card>
          <Card>
            <Text style={styles.section} accessibilityRole="header">
              Vista previa de los métodos de ingreso
            </Text>
            <Text style={styles.note}>Son ejemplos: no se envía nada y todo usuario y contraseña se rechaza.</Text>
            <SignInMethods methods={services.demo.methods} password={services.demo.password} />
          </Card>
        </>
      ) : (
        <Alert tone="info" title="El ingreso todavía no está disponible" body="Use la aplicación web mientras tanto." />
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: space.lg, gap: space.xl },
  brand: { color: colors.logoNavy, fontSize: font.title, fontWeight: '800' },
  institution: { color: colors.inkSoft, fontSize: font.body },
  section: { color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  note: { color: colors.inkSoft, fontSize: font.small },
  example: { color: colors.ink, fontSize: font.small },
})
