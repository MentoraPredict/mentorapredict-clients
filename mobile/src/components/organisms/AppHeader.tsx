import { roleColors } from '@mentorapredict/core/role-colors'
import { roleLabel, type InstitutionRole } from '@mentorapredict/core/roles'
import { Bell, ChevronDown, IdCard, LogOut } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { RoleCorner } from '@/components/atoms/RoleCorner'
import { RoleIcon } from '@/components/atoms/RoleIcon'
import { roleIcon } from '@/theme/roleIcons'
import { colors, font, radius, space, TOUCH } from '@/theme/tokens'
import { Sheet } from './Sheet'
import { SheetRow } from './SheetRow'

interface AppHeaderProps {
  institution: string
  role: InstitutionRole
  roles: readonly InstitutionRole[]
  onChooseRole: (role: InstitutionRole) => void
  /** The notifications are the screen that is open. */
  notificationsOpen: boolean
  onNotifications: () => void
  onAccount: () => void
  onSignOut: () => void
}

export function AppHeader({ institution, role, roles, onChooseRole, notificationsOpen, onNotifications, onAccount, onSignOut }: AppHeaderProps) {
  const { top } = useSafeAreaInsets()
  const [open, setOpen] = useState(false)
  const { main } = roleColors(role)
  const close = (then: () => void) => () => {
    setOpen(false)
    then()
  }

  return (
    <View style={[styles.safe, { paddingTop: top }]}>
      <View style={[styles.header, { borderColor: main }]}>
        <View style={styles.names}>
          <Text style={styles.brand}>MentoraPredict</Text>
          <Text style={styles.institution} numberOfLines={1}>
            {institution}
          </Text>
          <Text style={[styles.role, { color: main }]} numberOfLines={1}>
            {roleLabel(role)}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Notificaciones"
          accessibilityState={{ selected: notificationsOpen }}
          onPress={onNotifications}
          style={[styles.bell, notificationsOpen && styles.bellOpen]}
        >
          <Bell size={22} color={notificationsOpen ? colors.brand : colors.inkSoft} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Abrir el menú de usuario. Rol activo: ${roleLabel(role)}`}
          onPress={() => setOpen(true)}
          style={styles.menu}
        >
          <RoleIcon of={role} size={22} color={main} />
          <ChevronDown size={16} color={colors.inkSoft} />
        </Pressable>
        <RoleCorner role={role} />
      </View>

      <Sheet title="Su cuenta" visible={open} onClose={() => setOpen(false)}>
        {roles.length > 1 && <Text style={styles.group}>Rol activo</Text>}
        {roles.length > 1 &&
          roles.map((option) => (
            <SheetRow
              key={option}
              label={roleLabel(option)}
              icon={roleIcon(option)}
              color={roleColors(option).main}
              checked={option === role}
              onPress={close(() => onChooseRole(option))}
            />
          ))}
        <SheetRow label="Mi cuenta" icon={IdCard} onPress={close(onAccount)} />
        <SheetRow label="Cerrar sesión" icon={LogOut} onPress={close(onSignOut)} />
      </Sheet>
    </View>
  )
}

const styles = StyleSheet.create({
  safe: { backgroundColor: colors.sheet },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderTopWidth: 4, borderBottomWidth: 4, paddingLeft: space.lg, paddingRight: 52, paddingVertical: space.sm },
  names: { flex: 1 },
  brand: { color: colors.logoNavy, fontSize: font.body, fontWeight: '800' },
  institution: { color: colors.ink, fontSize: font.small },
  role: { fontSize: font.small, fontWeight: '600' },
  menu: { minWidth: TOUCH, minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, borderWidth: 1, borderColor: colors.line, borderRadius: radius.control, paddingHorizontal: space.sm },
  bell: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control },
  bellOpen: { backgroundColor: colors.brandSoft },
  group: { color: colors.inkSoft, fontSize: font.small, fontWeight: '700' },
})
