import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { colors, radius, space } from '@/theme/tokens'

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.sheet, borderColor: colors.line, borderWidth: 1, borderRadius: radius.card, padding: space.lg, gap: space.md },
})
