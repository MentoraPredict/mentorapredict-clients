import { roleColors } from '@mentorapredict/core/role-colors'
import type { InstitutionRole } from '@mentorapredict/core/roles'
import { StyleSheet, View } from 'react-native'
import Svg, { Polygon } from 'react-native-svg'
import { colors } from '@/theme/tokens'

/**
 * The corner of the header that makes the active role easy to recognise: a triangle, a white gap and
 * a stripe, as on the web. It is decoration: screen readers skip it and it takes no touches.
 */
export function RoleCorner({ role }: { role: InstitutionRole }) {
  const { main } = roleColors(role)
  return (
    <View style={styles.corner} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={46} height={46} viewBox="0 0 64 64">
        <Polygon points="0,0 7,0 64,57 64,64" fill={main} />
        <Polygon points="7,0 14,0 64,50 64,57" fill={colors.sheet} />
        <Polygon points="14,0 64,0 64,50" fill={main} />
      </Svg>
    </View>
  )
}

const styles = StyleSheet.create({
  // Over the top stripe of the header, so the white gap also cuts it.
  corner: { position: 'absolute', top: -4, right: 0, pointerEvents: 'none' },
})
