import type { LucideIcon } from 'lucide-react-native'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Badge } from '@/components/atoms/Badge'
import { colors, font, radius, space } from '@/theme/tokens'

interface AppTileProps {
  label: string
  description: string
  icon: LucideIcon
  note?: string
  onPress: () => void
}

export function AppTile({ label, description, icon: Icon, note, onPress }: AppTileProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={note ? `${label}. ${note}` : label}
      accessibilityHint={description}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <Icon size={22} color={colors.brand} />
      </View>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.description}>{description}</Text>
        {note !== undefined && <Badge label={note} />}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  tile: { flexDirection: 'row', gap: space.md, backgroundColor: colors.sheet, borderColor: colors.line, borderWidth: 1, borderRadius: radius.card, padding: space.lg },
  pressed: { backgroundColor: colors.brandSoft },
  icon: { width: 40, height: 40, borderRadius: radius.card, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: space.xs },
  label: { color: colors.ink, fontSize: font.body, fontWeight: '700' },
  description: { color: colors.inkSoft, fontSize: font.small },
})
