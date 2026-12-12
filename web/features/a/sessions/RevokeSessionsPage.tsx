import { useRef, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import type { components } from '@/api/contract/identity'
import { useWorkspace } from '@/app/workspaceContext'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { usePageTitle } from '@/pages/usePageTitle'
import { revokeUserSessions } from '../identity/api'
import { FailureNotice } from '../identity/FailureNotice'
import { isUuid } from '../identity/validation'

type Result = ApiResult<components['schemas']['SessionRevocationResponse']>

const FAILURE_TEXTS: Partial<Record<string, { title: string; body: string }>> = {
  invalid: { title: 'Identificador inválido', body: 'Revise el identificador de la cuenta.' },
  'not-found': { title: 'Usuario no encontrado', body: 'Su institución no tiene un usuario con ese identificador.' },
  unavailable: {
    title: 'No se pudo completar la revocación',
    body: 'Puede que los tokens ya se rechacen, pero no se confirmó el cierre de las sesiones. Repita la solicitud: es seguro.',
  },
}

const dateTime = new Intl.DateTimeFormat('es-EC', { dateStyle: 'long', timeStyle: 'long' })

export default function RevokeSessionsPage() {
  usePageTitle('Revocar sesiones')
  const api = useApi()
  const { claims } = useWorkspace()
  const [userId, setUserId] = useState('')
  const [error, setError] = useState<string>()
  /** The account that the person is about to revoke. */
  const [target, setTarget] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const own = target === claims.sub.toLowerCase()

  const review = (event: FormEvent) => {
    event.preventDefault()
    const value = userId.trim().toLowerCase()
    if (!isUuid(value)) {
      setError('Escriba un identificador con el formato UUID.')
      return input.current?.focus()
    }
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

  const restart = () => {
    setUserId('')
    setTarget(null)
    setResult(null)
  }

  return (
    <>
      <PageHeader
        title="Revocar sesiones"
        lead="Cierre todas las sesiones de un usuario, por ejemplo ante el robo de un dispositivo."
      />

      {result && !result.ok && (
        <FailureNotice
          failure={result.failure}
          {...FAILURE_TEXTS[result.failure]}
          onRetry={() => void revoke()}
          retryLabel="Repetir la solicitud"
        />
      )}

      {result?.ok ? (
        <Alert tone="success" focus title="Sesiones revocadas">
          <p>
            Cuenta: <span className="font-mono text-sm break-all">{result.data.userId}</span>
          </p>
          <p>
            Los tokens emitidos hasta el {dateTime.format(new Date(result.data.revokedAt))} ya no se aceptan en el servicio
            de identidad, y las sesiones cerradas no se pueden renovar. Otros servicios pueden tardar en rechazar un token
            hasta que caduque.
          </p>
          <Button onClick={restart}>Revocar otra cuenta</Button>
        </Alert>
      ) : target ? (
        <Card className="max-w-2xl p-6">
          <Alert tone="warning" focus title="Confirme la revocación">
            <p>
              Va a cerrar todas las sesiones de la cuenta{' '}
              <strong className="font-mono text-sm break-all">{target}</strong>. La persona tendrá que volver a ingresar.
            </p>
            {own && <p className="font-semibold">Es su propia cuenta: su sesión actual también se cerrará.</p>}
          </Alert>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button variant="danger" busy={sending} onClick={() => void revoke()}>
              {sending ? 'Revocando…' : 'Revocar todas las sesiones'}
            </Button>
            <Button variant="secondary" disabled={sending} onClick={() => { setTarget(null); setResult(null) }}>
              Cancelar
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="max-w-2xl p-6">
          <form noValidate onSubmit={review} className="flex flex-col gap-5">
            <TextField
              ref={input}
              label="Identificador de la cuenta"
              hint="El UUID de la cuenta. La búsqueda de usuarios aún no está disponible."
              error={error}
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              required
            />
            <div>
              <Button type="submit">Continuar</Button>
            </div>
          </form>
        </Card>
      )}
    </>
  )
}
