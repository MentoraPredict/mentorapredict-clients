import { StyleSheet, Text, View } from 'react-native'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { PageHeader } from '@/components/molecules/PageHeader'
import { PreviewNotice } from '@/components/molecules/PreviewNotice'
import { colors, font } from '@/theme/tokens'

const FIELDS = [
  ['Motivo', 'El motivo que escriba soporte.'],
  ['Caducidad', 'La fecha y hora en que termina el acceso aprobado.'],
] as const

/** MPC-634 (HU-IDN-007). Waits for the contract of MPC-100. Only the side of the institution. */
export function SupportApprovalScreen() {
  return (
    <>
      <PageHeader title="Acceso excepcional de soporte" lead="Revise y apruebe las solicitudes de soporte para entrar en su institución." />
      <PreviewNotice />
      <Card>
        <Text style={styles.subtitle} accessibilityRole="header">
          Solicitud de ejemplo
        </Text>
        <Badge label="Pendiente" />
        {FIELDS.map(([name, value]) => (
          <View key={name}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ))}
        <Button label="Aprobar acceso" disabled />
        <Button variant="secondary" label="Rechazar" disabled />
      </Card>
    </>
  )
}

const styles = StyleSheet.create({
  subtitle: { color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  name: { color: colors.inkSoft, fontSize: font.small, fontWeight: '700' },
  value: { color: colors.ink, fontSize: font.body },
})
