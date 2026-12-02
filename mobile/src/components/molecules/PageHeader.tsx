import { StyleSheet, Text, View } from 'react-native'
import { colors, font, space } from '@/theme/tokens'

export function PageHeader({ title, lead }: { title: string; lead?: string }) {
  return (
    <View style={styles.header}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {lead !== undefined && <Text style={styles.lead}>{lead}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  header: { gap: space.xs },
  title: { color: colors.ink, fontSize: font.title, fontWeight: '700' },
  lead: { color: colors.inkSoft, fontSize: font.body },
})
