import type { Failure } from '@mentorapredict/core/api'
import { listRoles, readUserRoles } from '@mentorapredict/core/identity/api'
import { isUuid } from '@mentorapredict/core/identity/validation'
import { INSTITUTION_ROLES, isBaseRole } from '@mentorapredict/core/roles'
import { useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { colors, font } from '@/theme/tokens'
import { useApi } from '@/workspace/SessionContext'
import { FailureNotice } from '../identity/FailureNotice'

type Outcome = { ok: true; roles: { code: string; name: string }[] } | { ok: false; failure: Failure }

/** MPC-630, only the consultation: roles are assigned and removed on the web (MPC-614). */
export function UserRolesScreen() {
  const api = useApi()
  const [userId, setUserId] = useState('')
  const [error, setError] = useState<string>()
  const [loading, setLoading] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  const consult = async () => {
    if (loading) return
    const value = userId.trim().toLowerCase()
    if (!isUuid(value)) return setError('Escriba un identificador con el formato UUID.')
    setError(undefined)
    setOutcome(null)
    setLoading(true)
    const [assigned, catalogue] = await Promise.all([readUserRoles(api, value), listRoles(api)])
    setLoading(false)
    if (!assigned.ok) return setOutcome({ ok: false, failure: assigned.failure })
    // Without the catalogue the custom roles are still listed, with a generic name.
    const custom = catalogue.ok ? catalogue.data.roles : []
    const name = (code: string) =>
      isBaseRole(code) ? INSTITUTION_ROLES[code] : (custom.find((role) => role.token === code)?.name ?? 'Rol personalizado')
    setOutcome({ ok: true, roles: assigned.data.roles.map((code) => ({ code, name: name(code) })) })
  }

  return (
    <>
      <PageHeader title="Roles de un usuario" lead="Consulte los roles de una persona de su institución." />
      <Alert
        tone="info"
        title="Solo consulta en el teléfono"
        body="Para asignar o retirar roles use la web. Mientras Keycloak emita los tokens, las asignaciones no cambian lo que la persona ve al ingresar."
      />
      <Card>
        <TextField
          label="Identificador de la cuenta"
          hint="El UUID de la cuenta. La búsqueda de usuarios aún no está disponible."
          error={error}
          value={userId}
          onChangeText={setUserId}
          onSubmitEditing={() => void consult()}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Button label={loading ? 'Consultando…' : 'Consultar'} busy={loading} onPress={() => void consult()} />
      </Card>

      {outcome && !outcome.ok && (
        <FailureNotice
          failure={outcome.failure}
          {...(outcome.failure === 'not-found' && {
            title: 'Usuario no encontrado',
            body: 'Su institución no tiene un usuario con ese identificador.',
          })}
          onRetry={() => void consult()}
        />
      )}
      {outcome?.ok && (
        <Card>
          <Text style={styles.subtitle} accessibilityRole="header">
            Roles asignados
          </Text>
          {outcome.roles.length === 0 ? (
            <Text style={styles.soft}>Este usuario no tiene roles asignados en el servicio de identidad.</Text>
          ) : (
            outcome.roles.map((role) => (
              <Text key={role.code} style={styles.role}>
                {role.name}
              </Text>
            ))
          )}
        </Card>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  subtitle: { color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  role: { color: colors.ink, fontSize: font.body, fontWeight: '600' },
  soft: { color: colors.inkSoft, fontSize: font.body },
})
