import { StyleSheet, Text, View } from 'react-native'
import { Card } from '@/components/atoms/Card'
import { colors, font } from '@/theme/tokens'

/** Pairs of a name and its value, in a card. */
export function DataList({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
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
  )
}

const styles = StyleSheet.create({
  name: { color: colors.inkSoft, fontSize: font.small, fontWeight: '700' },
  value: { color: colors.ink, fontSize: font.body },
})
