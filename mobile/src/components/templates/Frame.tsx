import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { colors, space } from '@/theme/tokens'

interface FrameProps {
  header: ReactNode
  footer?: ReactNode
  /** Changes when the screen changes, so the new one starts at the top. */
  screenKey: string
  children: ReactNode
}

export function Frame({ header, footer, screenKey, children }: FrameProps) {
  return (
    <View style={styles.frame}>
      {header}
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView key={screenKey} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
      {footer}
    </View>
  )
}

const styles = StyleSheet.create({
  frame: { flex: 1, backgroundColor: colors.canvas },
  body: { flex: 1 },
  content: { padding: space.lg, gap: space.lg, paddingBottom: space.xl },
})
