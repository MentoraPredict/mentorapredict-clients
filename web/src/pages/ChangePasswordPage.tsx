import { changePassword } from '@mentorapredict/core/identity/api'
import { validateNewPassword } from '@mentorapredict/core/identity/password'
import { useRef, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { Failure } from '@/api/client'
import { useWorkspace } from '@/app/workspaceContext'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { TextField } from '@/components/molecules/TextField'
import { usePageTitle } from '@/pages/usePageTitle'

export function ChangePasswordPage() {
  const { claims } = useWorkspace()
  const api = useApi()
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [failure, setFailure] = useState<Failure | null>(null)
  const [success, setSuccess] = useState(false)
  const [busy, setBusy] = useState(false)
  const currentRef = useRef<HTMLInputElement>(null)
  usePageTitle('Cambiar contraseña')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setError('')
    setFailure(null)
    setSuccess(false)
    if (!current || !validateNewPassword('', current, password, confirmation)) {
      setError('Revise los datos: la contraseña nueva debe tener entre 8 y 128 caracteres, ser distinta de la actual y coincidir con la confirmación.')
      currentRef.current?.focus()
      return
    }
    setBusy(true)
    const result = await changePassword(api, { currentPassword: current, newPassword: password })
    setCurrent('')
    setPassword('')
    setConfirmation('')
    setBusy(false)
    if (result.ok) setSuccess(true)
    else setFailure(result.failure)
  }

  if (claims.idp !== 'propio') return <Alert tone="warning" title="No tiene permiso" focus><p>Esta opción está disponible para cuentas locales.</p></Alert>
  return (
    <>
      <h1 className="text-3xl font-bold">Cambiar contraseña</h1>
      {success && <Alert tone="success" title="Contraseña actualizada" focus><p>Las demás sesiones se cerraron. Esta sesión continúa activa.</p></Alert>}
      {failure && <Alert tone="danger" title={failure === 'unauthenticated' ? 'Su sesión ha vencido' : 'No pudimos cambiar su contraseña'} focus><p>{failure === 'forbidden' ? 'No se pudo verificar su cuenta o la contraseña actual.' : failure === 'unprocessable' ? 'La contraseña nueva no cumple las reglas. Elija otra.' : failure === 'unauthenticated' ? 'Ingrese de nuevo para continuar.' : 'Intente de nuevo en unos minutos.'}</p></Alert>}
      {error && <Alert tone="danger" title="Revise los datos" focus><p>{error}</p></Alert>}
      <Card className="max-w-2xl p-6">
        <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
          <TextField ref={currentRef} label="Contraseña actual" type="password" autoComplete="current-password" value={current} onChange={(event) => setCurrent(event.target.value)} required />
          <TextField label="Contraseña nueva" hint="De 8 a 128 caracteres y sin su nombre de usuario." type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} maxLength={128} required />
          <TextField label="Confirme la contraseña nueva" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} maxLength={128} required />
          <Button type="submit" busy={busy}>Cambiar contraseña</Button>
        </form>
      </Card>
    </>
  )
}
