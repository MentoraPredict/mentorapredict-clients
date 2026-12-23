import { roleColors } from '@mentorapredict/core/role-colors'
import { roleLabel, type InstitutionRole } from '@mentorapredict/core/roles'
import { Bell, IdCard, LogOut } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { RoleCorner } from '@/components/atoms/RoleCorner'
import { UserAvatar, type Person } from '@/components/atoms/UserAvatar'
import { roleIcon } from '@/theme/roleIcons'
import { colors, font, radius, space, TOUCH } from '@/theme/tokens'
import { Sheet } from './Sheet'
import { SheetRow } from './SheetRow'

interface AppHeaderProps {
  institution: string
  person: Person
  role: InstitutionRole
  roles: readonly InstitutionRole[]
  onChooseRole: (role: InstitutionRole) => void
  /** The notifications are the screen that is open. */
  notificationsOpen: boolean
  onNotifications: () => void
  onAccount: () => void
  onSignOut: () => void
}

export function AppHeader({ institution, person, role, roles, onChooseRole, notificationsOpen, onNotifications, onAccount, onSignOut }: AppHeaderProps) {
  const { top } = useSafeAreaInsets()
  const [open, setOpen] = useState(false)
  const { main, soft } = roleColors(role)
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
          <UserAvatar role={role} person={person} />
        </Pressable>
        <RoleCorner role={role} />
      </View>

      <Sheet title="Su cuenta" visible={open} onClose={() => setOpen(false)}>
        <View style={[styles.who, { backgroundColor: soft }]}>
          <UserAvatar role={role} person={person} large />
          <View style={styles.names}>
            {person.name !== undefined && <Text style={styles.person}>{person.name}</Text>}
            <Text style={[styles.role, { color: main }]}>{roleLabel(role)}</Text>
          </View>
        </View>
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
  menu: { minWidth: TOUCH, minHeight: TOUCH, alignItems: 'center', justifyContent: 'center' },
  who: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.card, padding: space.md },
  person: { color: colors.ink, fontSize: font.body, fontWeight: '700' },
  bell: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control },
  bellOpen: { backgroundColor: colors.brandSoft },
  group: { color: colors.inkSoft, fontSize: font.small, fontWeight: '700' },
})
