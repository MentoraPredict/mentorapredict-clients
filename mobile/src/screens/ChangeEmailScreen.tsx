import { StyleSheet, Text, View } from 'react-native'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { PageHeader } from '@/components/molecules/PageHeader'
import { PreviewNotice } from '@/components/molecules/PreviewNotice'
import { TextField } from '@/components/molecules/TextField'
import { colors, font } from '@/theme/tokens'

const STATES = [
  ['Pendiente', 'Se pidió el cambio, pero su correo actual sigue vigente hasta que confirme el nuevo.'],
  ['Confirmado', 'Demostró que controla la nueva dirección y el cambio quedó aplicado.'],
  ['Enlace no válido, vencido o ya usado', 'No se cambia nada. Debe pedir el cambio otra vez.'],
] as const

/** MPC-635. Waits for the mechanism and the contract of MPC-552. */
export function ChangeEmailScreen() {
  return (
    <>
      <PageHeader title="Cambiar el correo" lead="Cambie el correo de su propia cuenta y confirme que controla la nueva dirección." />
      <PreviewNotice />
      <Card>
        <TextField label="Nuevo correo electrónico" editable={false} keyboardType="email-address" />
        <Button label="Solicitar el cambio" disabled />
      </Card>
      <Card>
        <Text style={styles.subtitle} accessibilityRole="header">
          Estados de una solicitud
        </Text>
        {STATES.map(([name, meaning]) => (
          <View key={name}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.meaning}>{meaning}</Text>
          </View>
        ))}
      </Card>
    </>
  )
}

const styles = StyleSheet.create({
  subtitle: { color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  name: { color: colors.ink, fontSize: font.body, fontWeight: '600' },
  meaning: { color: colors.inkSoft, fontSize: font.body },
})
