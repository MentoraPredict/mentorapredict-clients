import { CircleQuestionMark, Ellipsis, LayoutGrid, type LucideIcon } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, radius, space } from '@/theme/tokens'
import { Sheet } from './Sheet'
import { SheetRow } from './SheetRow'

export interface BarItem {
  key: string
  label: string
  /** Short label for the bar. */
  short: string
  icon: LucideIcon
  note?: string
  active: boolean
  onPress: () => void
}

/** Options that fit in the bar besides "Aplicaciones" and "Más". */
const IN_BAR = 3

interface BottomBarProps {
  appName: string
  items: readonly BarItem[]
  onApps: () => void
  onHelp: () => void
}

/** The bar of the application that is open. The home page has none. */
export function BottomBar({ appName, items, onApps, onHelp }: BottomBarProps) {
  const { bottom } = useSafeAreaInsets()
  const [open, setOpen] = useState(false)
  const rest = items.slice(IN_BAR)
  const choose = (then: () => void) => () => {
    setOpen(false)
    then()
  }

  return (
    <View style={[styles.bar, { paddingBottom: bottom }]}>
      <Entry label="Aplicaciones" icon={LayoutGrid} onPress={onApps} />
      {items.slice(0, IN_BAR).map((item) => (
        <Entry key={item.key} label={item.short} spoken={item.label} icon={item.icon} active={item.active} onPress={item.onPress} />
      ))}
      <Entry label="Más" icon={Ellipsis} active={rest.some((item) => item.active)} onPress={() => setOpen(true)} />

      <Sheet title={appName} visible={open} onClose={() => setOpen(false)}>
        {rest.map((item) => (
          <SheetRow key={item.key} label={item.label} note={item.note} icon={item.icon} onPress={choose(item.onPress)} />
        ))}
        {/* The help is always in the same place (WCAG 3.2.6). */}
        <SheetRow label="Ayuda" icon={CircleQuestionMark} onPress={choose(onHelp)} />
      </Sheet>
    </View>
  )
}

interface EntryProps {
  label: string
  spoken?: string
  icon: LucideIcon
  active?: boolean
  onPress: () => void
}

function Entry({ label, spoken = label, icon: Icon, active = false, onPress }: EntryProps) {
  const color = active ? colors.brand : colors.inkSoft
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={spoken} accessibilityState={{ selected: active }} onPress={onPress} style={styles.entry}>
      <View style={[styles.pill, active && styles.activePill]}>
        <Icon size={22} color={color} />
      </View>
      <Text style={[styles.label, { color }, active && styles.activeLabel]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.sheet, borderTopWidth: 1, borderColor: colors.line },
  entry: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: space.xs },
  pill: { paddingHorizontal: space.md, paddingVertical: 2, borderRadius: radius.full },
  activePill: { backgroundColor: colors.brandSoft },
  label: { fontSize: 12 },
  activeLabel: { fontWeight: '700' },
})
