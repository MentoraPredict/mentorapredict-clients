import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { colors, font, space } from '@/theme/tokens'

/** Clean waiting state for screens that show their own failure notices. */
export function Waiting({ label }: { label: string }) {
  return (
    <View style={styles.waiting} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.brand} />
      <Text style={styles.text}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  waiting: { alignItems: 'center', gap: space.md },
  text: { color: colors.inkSoft, fontSize: font.body },
})
