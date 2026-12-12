import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native'
import { colors, font, radius, space, TOUCH } from '@/theme/tokens'

interface TextFieldProps extends TextInputProps {
  label: string
  hint?: string
  error?: string
}

export function TextField({ label, hint, error, editable = true, ...input }: TextFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...input}
        editable={editable}
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        accessibilityState={{ disabled: !editable }}
        style={[styles.input, error !== undefined && styles.invalid, !editable && styles.disabled]}
      />
      {error !== undefined && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      {hint !== undefined && <Text style={styles.hint}>{hint}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  field: { gap: space.xs },
  label: { color: colors.ink, fontSize: font.body, fontWeight: '600' },
  input: { minHeight: TOUCH, borderWidth: 1, borderColor: colors.control, borderRadius: radius.control, paddingHorizontal: space.md, fontSize: font.body, color: colors.ink, backgroundColor: colors.sheet },
  invalid: { borderColor: colors.danger, borderWidth: 2 },
  disabled: { backgroundColor: colors.canvas, borderColor: colors.line },
  error: { color: colors.danger, fontSize: font.small },
  hint: { color: colors.inkSoft, fontSize: font.small },
})
