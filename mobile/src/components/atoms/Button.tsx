import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, font, radius, space, TOUCH } from '@/theme/tokens'

interface ButtonProps {
  label: string
  onPress?: () => void
  variant?: 'primary' | 'secondary' | 'danger'
  busy?: boolean
  disabled?: boolean
}

export function Button({ label, onPress, variant = 'primary', busy = false, disabled = false }: ButtonProps) {
  const off = disabled || busy
  const textColor = variant === 'secondary' ? colors.ink : colors.onBrand
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [styles.base, styles[variant], (pressed || off) && styles.dimmed]}
    >
      <View style={styles.content}>
        {busy && <ActivityIndicator color={textColor} />}
        <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: { minHeight: TOUCH, borderRadius: radius.control, borderWidth: 1, paddingHorizontal: space.lg, paddingVertical: space.sm, justifyContent: 'center' },
  primary: { backgroundColor: colors.brand, borderColor: colors.brand },
  secondary: { backgroundColor: colors.sheet, borderColor: colors.control },
  danger: { backgroundColor: colors.danger, borderColor: colors.danger },
  dimmed: { opacity: 0.6 },
  content: { flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: font.body, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
})
