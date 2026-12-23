import { StyleSheet, Text, View } from 'react-native'
import { colors, font, radius, space } from '@/theme/tokens'

export function Badge({ label }: { label: string }) {
  return (
    <View style={styles.badge}>
      <Text style={styles.label}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', borderColor: colors.line, borderWidth: 1, borderRadius: radius.full, paddingHorizontal: space.sm, paddingVertical: 2 },
  label: { color: colors.inkSoft, fontSize: font.small },
})
