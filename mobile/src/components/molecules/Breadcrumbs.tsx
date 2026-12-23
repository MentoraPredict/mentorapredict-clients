import { House } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, font, radius } from '@/theme/tokens'

export interface Crumb {
  label: string
  /** Without it, the level is the current screen. */
  href?: string
}

const HEIGHT = 28
const TIP = 9

interface SegmentProps {
  first?: boolean
  current?: boolean
  children: ReactNode
}

/** One arrow: its notch, its body and its tip. A phone cannot clip a box, so the borders draw them. */
function Segment({ first, current, children }: SegmentProps) {
  const color = current ? colors.brand : colors.line
  return (
    <View style={styles.segment}>
      {!first && <View style={[styles.notch, { borderTopColor: color, borderBottomColor: color }]} />}
      <View style={[styles.body, first && styles.first, { backgroundColor: color }]}>{children}</View>
      <View style={[styles.tip, { borderLeftColor: color }]} />
    </View>
  )
}

/** Chained arrows. The home is a house and the middle levels are only "…", for lack of room. */
export function Breadcrumbs({ crumbs, onHome, onOpen }: { crumbs: readonly Crumb[]; onHome: () => void; onOpen: (href: string) => void }) {
  return (
    <View style={styles.row} accessibilityLabel="Ruta de navegación">
      <Pressable accessibilityRole="link" accessibilityLabel="Inicio" hitSlop={10} onPress={onHome}>
        <Segment first>
          <House size={14} color={colors.ink} />
        </Segment>
      </Pressable>
      {crumbs.map(({ label, href }, index) =>
        href ? (
          <Pressable key={label} style={styles.next} accessibilityRole="link" accessibilityLabel={label} hitSlop={10} onPress={() => onOpen(href)}>
            <Segment>
              <Text style={styles.text}>{index < crumbs.length - 1 ? '…' : label}</Text>
            </Segment>
          </Pressable>
        ) : (
          <View key={label} style={[styles.next, styles.shrink]} accessible accessibilityLabel={`Está en ${label}`}>
            <Segment current>
              <Text style={[styles.text, styles.currentText]} numberOfLines={1}>
                {label}
              </Text>
            </Segment>
          </View>
        ),
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  next: { marginLeft: 2 - TIP },
  shrink: { flexShrink: 1 },
  segment: { flexDirection: 'row' },
  notch: { width: 0, height: HEIGHT, borderTopWidth: HEIGHT / 2, borderBottomWidth: HEIGHT / 2, borderLeftWidth: TIP, borderLeftColor: 'transparent' },
  body: { height: HEIGHT, justifyContent: 'center', paddingHorizontal: 6, flexShrink: 1 },
  first: { paddingLeft: 9, borderTopLeftRadius: radius.control, borderBottomLeftRadius: radius.control },
  tip: { width: 0, height: HEIGHT, borderTopWidth: HEIGHT / 2, borderBottomWidth: HEIGHT / 2, borderLeftWidth: TIP, borderTopColor: 'transparent', borderBottomColor: 'transparent' },
  text: { color: colors.ink, fontSize: font.small },
  currentText: { color: colors.onBrand, fontWeight: '600' },
})
