import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ApiResult } from '@/api/client'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { Dialog } from '@/components/molecules/Dialog'
import { FAILURE_TEXTS } from '@mentorapredict/core/identity/failures'
import type { UserItem } from '@mentorapredict/core/identity/api'

interface BulkUserDialogProps {
  title: string
  users: readonly UserItem[]
  /** What is about to happen, before the button that confirms it. */
  children?: ReactNode
  confirmLabel: string
  /** The confirm button is red when the action cannot be undone. */
  danger?: boolean
  /** The person cannot confirm yet (for example, no role was chosen). */
  blocked?: boolean
  /** Applies the action to one user. */
  run: (user: UserItem) => Promise<ApiResult<unknown>>
  onClose: () => void
  /** The selection is not needed any more. */
  onFinished: () => void
}

type Outcome = 'ok' | { failure: keyof typeof FAILURE_TEXTS }

const SHOWN = 5

/**
 * The same action on several users, one after another, so that a failure is told for each person and
 * only the ones that failed are repeated. It does not close while it is working.
 */
export function BulkUserDialog({ title, users, children, confirmLabel, danger = false, blocked = false, run, onClose, onFinished }: BulkUserDialogProps) {
  const [stage, setStage] = useState<'confirm' | 'running' | 'done'>('confirm')
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({})
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const pending = users.filter((user) => outcomes[user.userId] !== 'ok')
  const failed = users.filter((user) => {
    const outcome = outcomes[user.userId]
    return outcome !== undefined && outcome !== 'ok'
  })
  const finished = users.length - pending.length

  const start = async () => {
    setStage('running')
    for (const user of pending) {
      const answer = await run(user)
      if (!alive.current) return
      setOutcomes((previous) => ({ ...previous, [user.userId]: answer.ok ? 'ok' : { failure: answer.failure } }))
    }
    setStage('done')
    onFinished()
  }

  return (
    <Dialog title={title} size="lg" footer={false} onClose={stage === 'running' ? () => undefined : onClose}>
      <div className="flex flex-col gap-4">
        <div>
          <p className="font-semibold">
            {users.length} {users.length === 1 ? 'persona' : 'personas'}
          </p>
          <ul className="mt-1 list-disc pl-5 text-sm text-ink-soft">
            {users.slice(0, SHOWN).map((user) => (
              <li key={user.userId}>{user.name}</li>
            ))}
            {users.length > SHOWN && <li>y {users.length - SHOWN} más</li>}
          </ul>
        </div>

        {stage === 'confirm' && children}

        {stage === 'running' && (
          <div role="status" className="flex flex-col gap-2">
            <p className="font-semibold">
              {finished} de {users.length}
            </p>
            <div className="h-2 overflow-hidden rounded-full bg-canvas">
              <div className="h-full bg-brand transition-[width]" style={{ width: `${(finished / users.length) * 100}%` }} />
            </div>
          </div>
        )}

        {stage === 'done' && failed.length === 0 && (
          <Alert tone="success" focus title={`Listo: ${users.length} de ${users.length}`} />
        )}
        {stage === 'done' && failed.length > 0 && (
          <Alert tone="warning" focus title={`${finished} de ${users.length} listas; ${failed.length} no se pudieron`}>
            <ul className="list-disc pl-5 text-sm">
              {failed.map((user) => {
                const outcome = outcomes[user.userId]
                return (
                  <li key={user.userId}>
                    {user.name}: {outcome && outcome !== 'ok' ? FAILURE_TEXTS[outcome.failure].title : ''}
                  </li>
                )
              })}
            </ul>
            <p className="text-sm">Repetirlo solo toca a esas personas: es seguro.</p>
          </Alert>
        )}

        <div className="flex flex-wrap justify-end gap-3">
          {stage === 'confirm' && (
            <>
              <Button variant="secondary" onClick={onClose}>
                Cancelar
              </Button>
              <Button variant={danger ? 'danger' : 'primary'} disabled={blocked} onClick={() => void start()}>
                {confirmLabel}
              </Button>
            </>
          )}
          {stage === 'running' && <Button busy>Trabajando…</Button>}
          {stage === 'done' && failed.length > 0 && (
            <Button variant="secondary" onClick={() => void start()}>
              Repetir las que fallaron
            </Button>
          )}
          {stage === 'done' && <Button onClick={onClose}>Cerrar</Button>}
        </div>
      </div>
    </Dialog>
  )
}
