import { Eye, EyeOff } from 'lucide-react-native'
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native'
import { colors, font, radius, space, TOUCH } from '@/theme/tokens'

interface TextFieldProps extends TextInputProps {
  label: string
  hint?: string
  error?: string
  /** For a secret: an eye inside the field shows it or hides it, as `secureTextEntry` says. */
  onToggleSecret?: () => void
}

export function TextField({ label, hint, error, editable = true, onToggleSecret, ...input }: TextFieldProps) {
  const EyeIcon = input.secureTextEntry ? Eye : EyeOff
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <TextInput
          {...input}
          editable={editable}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          accessibilityState={{ disabled: !editable }}
          style={[styles.input, onToggleSecret && styles.withEye, error !== undefined && styles.invalid, !editable && styles.disabled]}
        />
        {onToggleSecret && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${input.secureTextEntry ? 'Mostrar' : 'Ocultar'} ${label.toLowerCase()}`}
            accessibilityState={{ disabled: !editable }}
            disabled={!editable}
            onPress={onToggleSecret}
            style={styles.eye}
          >
            <EyeIcon size={22} color={colors.inkSoft} />
          </Pressable>
        )}
      </View>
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
  withEye: { paddingRight: TOUCH + space.xs },
  eye: { position: 'absolute', right: 0, top: 0, bottom: 0, width: TOUCH, alignItems: 'center', justifyContent: 'center' },
  invalid: { borderColor: colors.danger, borderWidth: 2 },
  disabled: { backgroundColor: colors.canvas, borderColor: colors.line },
  error: { color: colors.danger, fontSize: font.small },
  hint: { color: colors.inkSoft, fontSize: font.small },
})
