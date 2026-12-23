import { PanelLeftClose, PanelLeftOpen, type LucideIcon } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { colors, font, radius, space, TOUCH } from '@/theme/tokens'
import { SheetRow } from './SheetRow'

export interface RailItem {
  key: string
  label: string
  icon: LucideIcon
  note?: string
  active: boolean
  onPress: () => void
}

const WIDTH = 56

/**
 * The options of the open application. Collapsed it is a strip of icons; expanded it shows their
 * names over the content. It must be a child of the row that holds the content.
 */
export function SideRail({ appName, items }: { appName: string; items: readonly RailItem[] }) {
  const [open, setOpen] = useState(false)

  // The back button of the phone closes the panel before it leaves the screen.
  useEffect(() => {
    if (!open) return
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false)
      return true
    })
    return () => subscription.remove()
  }, [open])

  const choose = (then: () => void) => () => {
    setOpen(false)
    then()
  }

  if (!open) {
    return (
      <View style={styles.rail}>
        <RailButton label={`Mostrar las opciones de ${appName}`} icon={PanelLeftOpen} expanded={false} onPress={() => setOpen(true)} />
        <View style={styles.divider} />
        {items.map((item) => (
          <RailButton
            key={item.key}
            label={item.note ? `${item.label}. ${item.note}` : item.label}
            icon={item.icon}
            active={item.active}
            onPress={item.onPress}
          />
        ))}
      </View>
    )
  }

  return (
    <>
      {/* Keeps the place of the strip, so the content does not move. */}
      <View style={styles.place} />
      <View style={styles.overlay}>
        <View style={styles.panel}>
          <View style={styles.heading}>
            <RailButton label={`Ocultar las opciones de ${appName}`} icon={PanelLeftClose} expanded onPress={() => setOpen(false)} />
            <Text style={styles.title} accessibilityRole="header" numberOfLines={2}>
              {appName}
            </Text>
          </View>
          <ScrollView contentContainerStyle={styles.options}>
            {items.map((item) => (
              <SheetRow key={item.key} label={item.label} note={item.note} icon={item.icon} selected={item.active} onPress={choose(item.onPress)} />
            ))}
          </ScrollView>
        </View>
        {/* Touching outside also closes it. Screen readers use the button. */}
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityElementsHidden importantForAccessibility="no" />
      </View>
    </>
  )
}

interface RailButtonProps {
  label: string
  icon: LucideIcon
  active?: boolean
  /** Only for the button that opens and closes the panel. */
  expanded?: boolean
  onPress: () => void
}

function RailButton({ label, icon: Icon, active = false, expanded, onPress }: RailButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={expanded === undefined ? { selected: active } : { expanded }}
      onPress={onPress}
      style={({ pressed }) => [styles.button, (pressed || active) && styles.active]}
    >
      <Icon size={22} color={active ? colors.brand : colors.inkSoft} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  rail: { width: WIDTH, alignItems: 'center', gap: space.sm, paddingVertical: space.sm, backgroundColor: colors.sheet, borderRightWidth: 1, borderColor: colors.line },
  place: { width: WIDTH },
  divider: { alignSelf: 'stretch', height: 1, marginHorizontal: space.sm, backgroundColor: colors.line },
  button: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control },
  active: { backgroundColor: colors.brandSoft },
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, flexDirection: 'row', zIndex: 10, elevation: 8 },
  panel: { width: 264, maxWidth: '85%', paddingVertical: space.sm, backgroundColor: colors.sheet, borderRightWidth: 1, borderColor: colors.line },
  heading: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: 6 },
  title: { flex: 1, color: colors.ink, fontSize: font.body, fontWeight: '700' },
  options: { gap: space.xs, padding: space.sm },
  backdrop: { flex: 1, backgroundColor: 'rgba(26, 31, 43, 0.4)' },
})
