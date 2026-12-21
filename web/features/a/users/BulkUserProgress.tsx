import type { UserItem } from '@mentorapredict/core/identity/api'
import { FAILURE_TEXTS } from '@mentorapredict/core/identity/failures'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'

export type Outcome = 'ok' | { failure: keyof typeof FAILURE_TEXTS }

export function Progress({ done, total }: { done: number; total: number }) {
  return (
    <div role="status" className="flex flex-col gap-2">
      <p className="font-semibold">
        {done} de {total}
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-canvas">
        <div className="h-full bg-brand transition-[width]" style={{ width: `${(done / total) * 100}%` }} />
      </div>
    </div>
  )
}

const reasonOf = (outcome: Outcome | undefined) => (outcome && outcome !== 'ok' ? FAILURE_TEXTS[outcome.failure].title : '')

/** How it ended: everything went well, or who failed and why. */
export function Results({
  total,
  done,
  failed,
  outcomes,
}: {
  total: number
  done: number
  failed: readonly UserItem[]
  outcomes: Readonly<Record<string, Outcome>>
}) {
  if (failed.length === 0) return <Alert tone="success" focus title={`Listo: ${total} de ${total}`} />
  return (
    <Alert tone="warning" focus title={`${done} de ${total} listas; ${failed.length} no se pudieron`}>
      <ul className="list-disc pl-5 text-sm">
        {failed.map((user) => (
          <li key={user.userId}>
            {user.name}: {reasonOf(outcomes[user.userId])}
          </li>
        ))}
      </ul>
      <p className="text-sm">Repetirlo solo toca a esas personas: es seguro.</p>
    </Alert>
  )
}

export type Stage = 'confirm' | 'running' | 'done'

/** The buttons of each stage: confirming, working and, at the end, repeating what failed. */
export function Footer({
  stage,
  failures,
  confirmLabel,
  danger,
  blocked,
  onStart,
  onClose,
}: {
  stage: Stage
  failures: number
  confirmLabel: string
  danger: boolean
  blocked: boolean
  onStart: () => void
  onClose: () => void
}) {
  if (stage === 'running') return <Button busy>Trabajando…</Button>
  if (stage === 'done') {
    return (
      <>
        {failures > 0 && (
          <Button variant="secondary" onClick={onStart}>
            Repetir las que fallaron
          </Button>
        )}
        <Button onClick={onClose}>Cerrar</Button>
      </>
    )
  }
  return (
    <>
      <Button variant="secondary" onClick={onClose}>
        Cancelar
      </Button>
      <Button variant={danger ? 'danger' : 'primary'} disabled={blocked} onClick={onStart}>
        {confirmLabel}
      </Button>
    </>
  )
}
