import { StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Path } from 'react-native-svg'
import { colors, font, radius, space } from '@/theme/tokens'

function LogoMark() {
  return (
    <Svg viewBox="0 0 48 48" width={40} height={40}>
      <Circle cx="24" cy="8" r="6" fill={colors.logoTeal} />
      <Path d="M5 42V16l19 13 19-13v26h-7V29l-12 8-12-8v13z" fill={colors.logoNavy} />
    </Svg>
  )
}

/** The head of the sign-in: the mark, the institution and what the platform is for. */
export function SignInBrand({ institution }: { institution: string }) {
  const { top } = useSafeAreaInsets()

  return (
    <View style={[styles.brand, { paddingTop: top + space.xl }]}>
      <View style={[styles.circle, styles.above]} />
      <View style={[styles.circle, styles.below]} />
      <View style={styles.mark}>
        <LogoMark />
      </View>
      <View>
        <Text style={styles.name} accessibilityRole="header">
          MentoraPredict
        </Text>
        <Text style={styles.institution}>{institution}</Text>
      </View>
      <Text style={styles.headline}>La gestión de su institución, en un solo lugar.</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  brand: {
    backgroundColor: colors.logoNavy,
    borderBottomLeftRadius: space.xl,
    borderBottomRightRadius: space.xl,
    overflow: 'hidden',
    gap: space.md,
    paddingHorizontal: space.xl,
    // Room for the panel that rises over it.
    paddingBottom: space.xl * 2,
  },
  circle: { position: 'absolute', backgroundColor: colors.logoTeal, borderRadius: radius.full },
  above: { width: 220, height: 220, top: -80, right: -60, opacity: 0.3 },
  below: { width: 160, height: 160, bottom: -90, left: -40, opacity: 0.2 },
  mark: { width: 64, height: 64, borderRadius: radius.full, backgroundColor: colors.sheet, alignItems: 'center', justifyContent: 'center' },
  name: { color: colors.onBrand, fontSize: font.title, fontWeight: '800' },
  institution: { color: colors.onBrand, fontSize: font.body, opacity: 0.85 },
  headline: { color: colors.onBrand, fontSize: font.subtitle, fontWeight: '600' },
})
