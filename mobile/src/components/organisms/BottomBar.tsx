import { CircleQuestionMark, Ellipsis, House, IdCard, Info, LogOut, Search, type LucideIcon } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, radius, space } from '@/theme/tokens'
import { Sheet } from './Sheet'
import { SheetRow } from './SheetRow'

export type Tab = 'home' | 'search' | 'more'

interface BottomBarProps {
  /** The entry of the screen that is open. Inside an application there is none. */
  current?: Tab
  onHome: () => void
  onSearch: () => void
  onAccount: () => void
  onAbout: () => void
  onHelp: () => void
  onSignOut: () => void
}

/** The same bar on every screen and for every role. The options of an application are in its side rail. */
export function BottomBar({ current, onHome, onSearch, onAccount, onAbout, onHelp, onSignOut }: BottomBarProps) {
  const { bottom } = useSafeAreaInsets()
  const [open, setOpen] = useState(false)
  const choose = (then: () => void) => () => {
    setOpen(false)
    then()
  }

  return (
    <View style={[styles.bar, { paddingBottom: bottom }]}>
      <Entry label="Inicio" icon={House} active={current === 'home'} onPress={onHome} />
      <Entry label="Buscar" icon={Search} active={current === 'search'} onPress={onSearch} />
      <Entry label="Más" icon={Ellipsis} active={current === 'more'} onPress={() => setOpen(true)} />

      <Sheet title="Más" visible={open} onClose={() => setOpen(false)}>
        <SheetRow label="Mi cuenta" icon={IdCard} onPress={choose(onAccount)} />
        <SheetRow label="Acerca de la app" icon={Info} onPress={choose(onAbout)} />
        {/* The help is always in the same place (WCAG 3.2.6). */}
        <SheetRow label="Ayuda" icon={CircleQuestionMark} onPress={choose(onHelp)} />
        <SheetRow label="Cerrar sesión" icon={LogOut} onPress={choose(onSignOut)} />
      </Sheet>
    </View>
  )
}

interface EntryProps {
  label: string
  icon: LucideIcon
  active: boolean
  onPress: () => void
}

function Entry({ label, icon: Icon, active, onPress }: EntryProps) {
  const color = active ? colors.brand : colors.inkSoft
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: active }} onPress={onPress} style={styles.entry}>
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
