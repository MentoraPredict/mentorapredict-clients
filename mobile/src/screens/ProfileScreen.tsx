import { roleLabel } from '@mentorapredict/core/roles'
import { StyleSheet, Text, View } from 'react-native'
import { Card } from '@/components/atoms/Card'
import { PageHeader } from '@/components/molecules/PageHeader'
import { colors, font } from '@/theme/tokens'
import { useSession } from '@/workspace/SessionContext'

export function ProfileScreen() {
  const { claims, roles } = useSession()
  const rows = [
    ['Roles', roles.map(roleLabel).join(', ')],
    ['Identificador de la cuenta', claims.sub],
    ['Institución', claims.tid ?? 'Sin institución'],
    ['Forma de ingreso', claims.idp ?? 'No indicada'],
  ] as const

  return (
    <>
      <PageHeader title="Mi perfil" lead="Datos de su sesión." />
      <Card>
        {rows.map(([name, value]) => (
          <View key={name}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.value} selectable>
              {value}
            </Text>
          </View>
        ))}
      </Card>
    </>
  )
}

const styles = StyleSheet.create({
  name: { color: colors.inkSoft, fontSize: font.small, fontWeight: '700' },
  value: { color: colors.ink, fontSize: font.body },
})
