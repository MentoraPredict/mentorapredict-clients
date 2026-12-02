import type { ReactNode } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '@/components/atoms/Button'
import { colors, font, radius, space } from '@/theme/tokens'

interface SheetProps {
  title: string
  visible: boolean
  onClose: () => void
  children: ReactNode
}

/** A panel that rises from the bottom. The back button of the phone closes it. */
export function Sheet({ title, visible, onClose, children }: SheetProps) {
  const { bottom } = useSafeAreaInsets()
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        {/* Touching outside also closes it. Screen readers use the button. */}
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityElementsHidden importantForAccessibility="no" />
        <View style={[styles.panel, { paddingBottom: bottom + space.lg }]} accessibilityViewIsModal>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
          <Button variant="secondary" label="Cerrar" onPress={onClose} />
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(26, 31, 43, 0.4)' },
  panel: { maxHeight: '80%', backgroundColor: colors.sheet, borderTopLeftRadius: radius.dialog, borderTopRightRadius: radius.dialog, padding: space.lg, gap: space.md },
  title: { color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  content: { gap: space.sm },
})
