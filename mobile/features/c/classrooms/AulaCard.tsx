import type { Aula } from '@mentorapredict/core/classroom/api'
import { useRouter, type Href } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Badge } from '@/components/atoms/Badge'
import { Card } from '@/components/atoms/Card'
import { colors, font, radius, space } from '@/theme/tokens'

/** One classroom in a list. The whole card opens its detail. */
export function AulaCard({ aula }: { aula: Aula }) {
  const router = useRouter()
  const open = () => router.push(`/aulas/${aula.id}` as Href)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir aula ${aula.nombre}`}
      accessibilityHint={`${aula.codigo}. Año lectivo ${aula.anioLectivo}.`}
      onPress={open}
      style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
    >
      <Card>
        <View style={styles.heading}>
          <Text style={styles.title}>{aula.nombre}</Text>
          <Badge label={aula.estado === 'ACTIVA' ? 'Activa' : 'Cerrada'} />
        </View>
        <Text style={styles.meta}>
          {aula.codigo} · Año lectivo {aula.anioLectivo}
        </Text>
        <Text style={styles.action}>Abrir aula</Text>
      </Card>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  pressable: { borderRadius: radius.card },
  pressed: { opacity: 0.7 },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  title: { flexShrink: 1, color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  meta: { color: colors.inkSoft, fontSize: font.small },
  action: { color: colors.brand, fontSize: font.small, fontWeight: '700' },
})
