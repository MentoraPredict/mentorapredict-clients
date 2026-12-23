import { roleColors } from '@mentorapredict/core/role-colors'
import type { InstitutionRole } from '@mentorapredict/core/roles'
import { UserRound } from 'lucide-react-native'
import { useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { colors, font } from '@/theme/tokens'
import { RoleIcon } from './RoleIcon'

/** What is known of who is signed in. Both can be missing. */
export interface Person {
  name?: string
  picture?: string
}

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()

/** The photo of the person inside a ring of the colour of the active role, with its icon. */
export function UserAvatar({ role, person, large = false }: { role: InstitutionRole; person: Person; large?: boolean }) {
  const { main, soft } = roleColors(role)
  const [broken, setBroken] = useState<string>()
  const photo = person.picture !== broken ? person.picture : undefined
  const size = large ? 56 : 40

  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.ring, { borderColor: main, borderRadius: size / 2 }]}>
        {photo ? (
          <Image source={{ uri: photo }} onError={() => setBroken(photo)} style={[styles.face, { borderRadius: size / 2 }]} />
        ) : (
          <View style={[styles.face, { backgroundColor: soft, borderRadius: size / 2 }]}>
            {person.name ? <Text style={[styles.initials, { color: main }]}>{initials(person.name)}</Text> : <UserRound size={20} color={main} />}
          </View>
        )}
      </View>
      <View style={[styles.badge, { backgroundColor: main }]}>
        <RoleIcon of={role} size={11} color={colors.sheet} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  ring: { flex: 1, borderWidth: 2, padding: 2, backgroundColor: colors.sheet },
  face: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: font.small, fontWeight: '700' },
  badge: { position: 'absolute', right: -4, bottom: -2, width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.sheet, alignItems: 'center', justifyContent: 'center' },
})
