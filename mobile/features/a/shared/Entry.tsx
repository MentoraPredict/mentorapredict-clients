import type { ReactNode } from 'react'
import { StyleSheet, Text } from 'react-native'
import { Card } from '@/components/atoms/Card'
import { colors, font } from '@/theme/tokens'

/** One item of a list: a title and its lines. */
export function Entry({ title, lines = [], children }: { title: string; lines?: readonly string[]; children?: ReactNode }) {
  return (
    <Card>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {lines.map((line) => (
        <Text key={line} style={styles.line} selectable>
          {line}
        </Text>
      ))}
      {children}
    </Card>
  )
}

const styles = StyleSheet.create({
  title: { color: colors.ink, fontSize: font.body, fontWeight: '700' },
  line: { color: colors.inkSoft, fontSize: font.small },
})
