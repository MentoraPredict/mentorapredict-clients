import { useRouter, type Href } from 'expo-router'
import { StyleSheet, Text } from 'react-native'
import { Card } from '@/components/atoms/Card'
import { RoleLabel } from '@/components/atoms/RoleLabel'
import { Alert } from '@/components/molecules/Alert'
import { AppTile } from '@/components/molecules/AppTile'
import { PageHeader } from '@/components/molecules/PageHeader'
import { availableApps } from '@/navigation/apps'
import { colors, font } from '@/theme/tokens'
import { useSession, useSessionContext } from '@/workspace/SessionContext'
import { Shell } from './Shell'

/** Only the applications of the active role, without any menu. */
export function HomeScreen() {
  const router = useRouter()
  const { role } = useSession()
  const { activeModules } = useSessionContext()
  const apps = availableApps(role, activeModules)

  return (
    <Shell screenKey={`home-${role}`} tab="home">
      <Card>
        <PageHeader title="Inicio" />
        <RoleLabel role={role} prefix="Rol activo: " />
      </Card>
      <Text style={styles.subtitle} accessibilityRole="header">
        Aplicaciones
      </Text>
      {apps.length === 0 && (
        <Alert tone="info" title="Todavía no hay aplicaciones para su rol" body="Aparecerán aquí a medida que estén disponibles." />
      )}
      {apps.map((app) => (
        <AppTile
          key={app.path}
          label={app.label}
          description={app.description}
          icon={app.icon}
          onPress={() => router.push(`/${app.path}` as Href)}
        />
      ))}
    </Shell>
  )
}

const styles = StyleSheet.create({
  subtitle: { color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
})
