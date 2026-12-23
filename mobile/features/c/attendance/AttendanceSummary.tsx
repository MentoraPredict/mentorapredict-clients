import type { EstadoAsistencia } from '@mentorapredict/core/classroom/api'
import { StyleSheet, Text, View } from 'react-native'
import { Card } from '@/components/atoms/Card'
import { colors, font, space } from '@/theme/tokens'
import { countStates } from './summary'

const ITEMS = [
  ['presentes', 'Presentes'],
  ['atrasos', 'Atrasos'],
  ['faltasJustificadas', 'Faltas justificadas'],
  ['faltasInjustificadas', 'Faltas injustificadas'],
  ['permisos', 'Permisos'],
] as const

/** Counts of the states that the service returned, without filling in missing records. */
export function AttendanceSummary({ states }: { states: readonly EstadoAsistencia[] }) {
  const counts = countStates(states)
  return (
    <Card>
      <View style={styles.grid} accessibilityLabel="Resumen de asistencia">
        {ITEMS.map(([key, label]) => (
          <View key={key} style={styles.item}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.value}>{counts[key]}</Text>
          </View>
        ))}
      </View>
    </Card>
  )
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg },
  item: { minWidth: '30%', flexGrow: 1, gap: space.xs },
  label: { color: colors.inkSoft, fontSize: font.small, fontWeight: '600' },
  value: { color: colors.ink, fontSize: font.title, fontWeight: '700' },
})
