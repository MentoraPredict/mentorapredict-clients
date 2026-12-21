import { MonitorOff } from 'lucide-react'
import { useState } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import type { components } from '@/api/contract/identity'
import { useWorkspace } from '@/app/workspaceContext'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { EmptyState } from '@/components/molecules/EmptyState'
import { revokeUserSessions } from '../identity/api'
import { FailureNotice } from '@/components/molecules/FailureNotice'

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

interface RevokeSessionsProps {
  userId: string
  /** How the person is called on screen. */
  name: string
  /** The confirmation is open. The screen owns it, so that its menu of actions can open it too. */
  confirming: boolean
  onConfirmingChange: (confirming: boolean) => void
  onChanged?: () => void
}

/**
 * Closes every session of one account, after asking. The confirmation is opened from the menu of actions of
 * the screen; while it is closed, the tab only says that there is nothing to list.
 */
export function RevokeSessions({ userId, name, confirming, onConfirmingChange, onChanged }: RevokeSessionsProps) {
  const api = useApi()
  const { claims } = useWorkspace()
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const own = userId === claims.sub.toLowerCase()

  // Asking again, for example from the menu of actions, starts over: the old result is not shown.
  const [wasConfirming, setWasConfirming] = useState(confirming)
  if (confirming !== wasConfirming) {
    setWasConfirming(confirming)
    if (confirming) setResult(null)
  }

  const revoke = async () => {
    if (sending) return
    setSending(true)
    setResult(null)
    const answer = await revokeUserSessions(api, userId)
    setResult(answer)
    setSending(false)
    if (answer.ok) onChanged?.()
  }

  return (
    <div className="flex flex-col gap-3">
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
            Los tokens emitidos hasta el {dateTime.format(new Date(result.data.revokedAt))} ya no se aceptan en el servicio
            de identidad, y las sesiones cerradas no se pueden renovar. Otros servicios pueden tardar en rechazar un token
            hasta que caduque.
          </p>
        </Alert>
      ) : confirming ? (
        <Card className="max-w-2xl p-6">
          <Alert tone="warning" focus title="Confirme la revocación">
            <p>
              Va a cerrar todas las sesiones de <strong>{name}</strong>. La persona tendrá que volver a ingresar.
            </p>
            {own && <p className="font-semibold">Es su propia cuenta: su sesión actual también se cerrará.</p>}
          </Alert>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button variant="danger" busy={sending} onClick={() => void revoke()}>
              {sending ? 'Revocando…' : 'Revocar todas las sesiones'}
            </Button>
            <Button
              variant="secondary"
              disabled={sending}
              onClick={() => {
                onConfirmingChange(false)
                setResult(null)
              }}
            >
              Cancelar
            </Button>
          </div>
        </Card>
      ) : (
        <EmptyState icon={MonitorOff} title="No hay sesiones para mostrar">
          El servicio de identidad todavía no lista las sesiones activas de una persona. Para cerrarlas todas, use «Revocar todas las
          sesiones» en el menú Acciones.
        </EmptyState>
      )}
    </div>
  )
}
