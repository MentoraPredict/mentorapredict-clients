import type { ApiResult } from '@mentorapredict/core/api'
import { revokeUserSessions } from '@mentorapredict/core/identity/api'
import type { components } from '@mentorapredict/core/identity/contract'
import { isUuid } from '@mentorapredict/core/identity/validation'
import { useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { colors, font } from '@/theme/tokens'
import { useApi, useSession } from '@/workspace/SessionContext'
import { FailureNotice } from '../identity/FailureNotice'

type Result = ApiResult<components['schemas']['SessionRevocationResponse']>

const FAILURE_TEXTS: Partial<Record<string, { title: string; body: string }>> = {
  invalid: { title: 'Identificador inválido', body: 'Revise el identificador de la cuenta.' },
  'not-found': { title: 'Usuario no encontrado', body: 'Su institución no tiene un usuario con ese identificador.' },
  unavailable: {
    title: 'No se pudo completar la revocación',
    body: 'El servidor no respondió. Puede que los tokens ya se rechacen, pero no se confirmó el cierre de las sesiones. Repita la solicitud: es seguro.',
  },
}

/** MPC-632 (HU-IDN-008). */
export function RevokeSessionsScreen() {
  const api = useApi()
  const { claims } = useSession()
  const [userId, setUserId] = useState('')
  const [error, setError] = useState<string>()
  /** The account that the person is about to revoke. */
  const [target, setTarget] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const own = target === claims.sub.toLowerCase()

  const review = () => {
    const value = userId.trim().toLowerCase()
    if (!isUuid(value)) return setError('Escriba un identificador con el formato UUID.')
    setError(undefined)
    setResult(null)
    setTarget(value)
  }

  const revoke = async () => {
    if (!target || sending) return
    setSending(true)
    setResult(null)
    setResult(await revokeUserSessions(api, target))
    setSending(false)
  }

  const back = () => {
    setTarget(null)
    setResult(null)
  }

  const restart = () => {
    setUserId('')
    back()
  }

  return (
    <>
      <PageHeader title="Revocar sesiones" lead="Cierre todas las sesiones de un usuario, por ejemplo ante el robo de un dispositivo." />

      {result && !result.ok && (
        <FailureNotice failure={result.failure} {...FAILURE_TEXTS[result.failure]} onRetry={() => void revoke()} />
      )}

      {result?.ok ? (
        <Alert
          tone="success"
          title="Sesiones revocadas"
          body={`Cuenta: ${result.data.userId}. Los tokens emitidos hasta el ${new Date(result.data.revokedAt).toLocaleString('es-EC')} ya no se aceptan en el servicio de identidad. Otros servicios pueden tardar en rechazar un token hasta que caduque.`}
        >
          <Button label="Revocar otra cuenta" onPress={restart} />
        </Alert>
      ) : target ? (
        <Card>
          <Alert
            tone="warning"
            title="Confirme la revocación"
            body={`Va a cerrar todas las sesiones de la cuenta ${target}. La persona tendrá que volver a ingresar.`}
          >
            {own && <Text style={styles.strong}>Es su propia cuenta: su sesión actual también se cerrará.</Text>}
          </Alert>
          <Button variant="danger" label={sending ? 'Revocando…' : 'Revocar todas las sesiones'} busy={sending} onPress={() => void revoke()} />
          <Button variant="secondary" label="Cancelar" disabled={sending} onPress={back} />
        </Card>
      ) : (
        <Card>
          <TextField
            label="Identificador de la cuenta"
            hint="El UUID de la cuenta. La búsqueda de usuarios aún no está disponible."
            error={error}
            value={userId}
            onChangeText={setUserId}
            onSubmitEditing={review}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Button label="Continuar" onPress={review} />
        </Card>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  strong: { color: colors.ink, fontSize: font.body, fontWeight: '700' },
})
