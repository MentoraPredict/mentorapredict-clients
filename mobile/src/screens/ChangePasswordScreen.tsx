import { changePassword } from '@mentorapredict/core/identity/api'
import { validateNewPassword } from '@mentorapredict/core/identity/password'
import { useState } from 'react'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { useApi, useSession } from '@/workspace/SessionContext'

export function ChangePasswordScreen() {
  const { claims } = useSession()
  const api = useApi()
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [notice, setNotice] = useState<{ title: string; body: string; success: boolean } | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (busy) return
    setNotice(null)
    if (!current || !validateNewPassword('', current, password, confirmation)) {
      setNotice({ title: 'Revise los datos', body: 'La contraseña nueva debe tener de 8 a 128 caracteres, ser distinta de la actual y coincidir con la confirmación.', success: false })
      return
    }
    setBusy(true)
    const result = await changePassword(api, { currentPassword: current, newPassword: password })
    setCurrent('')
    setPassword('')
    setConfirmation('')
    setBusy(false)
    if (result.ok) setNotice({ title: 'Contraseña actualizada', body: 'Las demás sesiones se cerraron. Esta sesión continúa activa.', success: true })
    else setNotice({ title: result.failure === 'unauthenticated' ? 'Su sesión ha vencido' : 'No pudimos cambiar su contraseña', body: result.failure === 'unprocessable' ? 'La contraseña nueva no cumple las reglas. Elija otra.' : result.failure === 'forbidden' ? 'No se pudo verificar su cuenta o la contraseña actual.' : 'Intente de nuevo en unos minutos.', success: false })
  }

  if (claims.idp !== 'propio') return <Alert tone="warning" title="No tiene permiso" body="Esta opción está disponible para cuentas locales." />
  return (
    <>
      <PageHeader title="Cambiar contraseña" lead="Elija una contraseña nueva para su cuenta." />
      {notice && <Alert tone={notice.success ? 'success' : 'danger'} title={notice.title} body={notice.body} />}
      <Card>
        <TextField label="Contraseña actual" secureTextEntry autoCapitalize="none" autoComplete="current-password" value={current} onChangeText={setCurrent} />
        <TextField label="Contraseña nueva" hint="De 8 a 128 caracteres y sin su nombre de usuario." secureTextEntry autoCapitalize="none" autoComplete="new-password" maxLength={128} value={password} onChangeText={setPassword} />
        <TextField label="Confirme la contraseña nueva" secureTextEntry autoCapitalize="none" autoComplete="new-password" maxLength={128} value={confirmation} onChangeText={setConfirmation} />
        <Button label="Cambiar contraseña" busy={busy} onPress={() => void submit()} />
      </Card>
    </>
  )
}
