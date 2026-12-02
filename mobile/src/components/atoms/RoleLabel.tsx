import { roleColors } from '@mentorapredict/core/role-colors'
import { roleLabel, type InstitutionRole } from '@mentorapredict/core/roles'
import { StyleSheet, Text, View } from 'react-native'
import { font, radius, space } from '@/theme/tokens'
import { RoleIcon } from './RoleIcon'

/** The role is always written with its icon: it never depends on the colour alone. */
export function RoleLabel({ role, prefix = '' }: { role: InstitutionRole; prefix?: string }) {
  const { main, soft } = roleColors(role)
  return (
    <View style={[styles.label, { backgroundColor: soft }]}>
      <RoleIcon of={role} size={14} color={main} />
      <Text style={[styles.text, { color: main }]}>
        {prefix}
        {roleLabel(role)}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  label: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: space.xs, borderRadius: radius.full, paddingHorizontal: space.md, paddingVertical: space.xs, maxWidth: '100%' },
  text: { fontSize: font.small, fontWeight: '600', flexShrink: 1 },
})
