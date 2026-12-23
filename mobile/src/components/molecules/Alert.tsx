import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { colors, font, radius, space } from '@/theme/tokens'

const TONES = {
  info: { icon: Info, main: colors.info, soft: colors.infoSoft },
  success: { icon: CircleCheck, main: colors.success, soft: colors.successSoft },
  warning: { icon: TriangleAlert, main: colors.warning, soft: colors.warningSoft },
  danger: { icon: CircleAlert, main: colors.danger, soft: colors.dangerSoft },
} as const

interface AlertProps {
  tone: keyof typeof TONES
  title: string
  body?: string
  children?: ReactNode
}

export function Alert({ tone, title, body, children }: AlertProps) {
  const { icon: Icon, main, soft } = TONES[tone]
  return (
    <View
      style={[styles.alert, { backgroundColor: soft, borderColor: main }]}
      // Screen readers announce the result of an action.
      accessibilityLiveRegion={tone === 'info' ? 'none' : 'polite'}
      role={tone === 'danger' ? 'alert' : undefined}
    >
      <Icon size={20} color={main} />
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        {body !== undefined && <Text style={styles.body}>{body}</Text>}
        {children}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  alert: { flexDirection: 'row', gap: space.md, borderWidth: 1, borderRadius: radius.card, padding: space.md },
  text: { flex: 1, gap: space.sm },
  title: { color: colors.ink, fontSize: font.body, fontWeight: '700' },
  body: { color: colors.ink, fontSize: font.body },
})
