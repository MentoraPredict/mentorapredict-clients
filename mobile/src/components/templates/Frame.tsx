import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { colors, space } from '@/theme/tokens'

interface FrameProps {
  header: ReactNode
  footer: ReactNode
  /** Beside the content, on the left. */
  side?: ReactNode
  /** Changes when the screen changes, so the new one starts at the top. */
  screenKey: string
  children: ReactNode
}

export function Frame({ header, footer, side, screenKey, children }: FrameProps) {
  return (
    <View style={styles.frame}>
      {header}
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.row}>
          {side}
          <ScrollView key={screenKey} style={styles.body} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
      {footer}
    </View>
  )
}

const styles = StyleSheet.create({
  frame: { flex: 1, backgroundColor: colors.canvas },
  body: { flex: 1 },
  row: { flex: 1, flexDirection: 'row' },
  content: { padding: space.lg, gap: space.lg, paddingBottom: space.xl },
})
