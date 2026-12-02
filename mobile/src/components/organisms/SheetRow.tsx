import type { LucideIcon } from 'lucide-react-native'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, font, radius, space, TOUCH } from '@/theme/tokens'

interface SheetRowProps {
  label: string
  note?: string
  icon: LucideIcon
  color?: string
  /** Present when the rows are a choice of one. */
  checked?: boolean
  onPress: () => void
}

export function SheetRow({ label, note, icon: Icon, color = colors.inkSoft, checked, onPress }: SheetRowProps) {
  return (
    <Pressable
      accessibilityRole={checked === undefined ? 'button' : 'radio'}
      accessibilityState={checked === undefined ? undefined : { checked }}
      accessibilityLabel={note ? `${label}. ${note}` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, (pressed || checked) && styles.selected]}
    >
      <Icon size={20} color={color} />
      <View style={styles.text}>
        <Text style={[styles.label, checked && styles.strong]}>{label}</Text>
        {note !== undefined && <Text style={styles.note}>{note}</Text>}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.control },
  selected: { backgroundColor: colors.brandSoft },
  text: { flex: 1 },
  label: { color: colors.ink, fontSize: font.body },
  strong: { fontWeight: '700' },
  note: { color: colors.inkSoft, fontSize: font.small },
})
