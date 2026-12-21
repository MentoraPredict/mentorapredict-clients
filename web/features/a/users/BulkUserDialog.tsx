import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ApiResult } from '@/api/client'
import { Dialog } from '@/components/molecules/Dialog'
import type { UserItem } from '@mentorapredict/core/identity/api'
import { Footer, Progress, Results, type Outcome, type Stage } from './BulkUserProgress'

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

const SHOWN = 5

/**
 * The same action on several users, one after another, so that a failure is told for each person and
 * only the ones that failed are repeated. It does not close while it is working.
 */
export function BulkUserDialog({ title, users, children, confirmLabel, danger = false, blocked = false, run, onClose, onFinished }: BulkUserDialogProps) {
  const [stage, setStage] = useState<Stage>('confirm')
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

        {stage === 'running' && <Progress done={finished} total={users.length} />}

        {stage === 'done' && <Results total={users.length} done={finished} failed={failed} outcomes={outcomes} />}

        <div className="flex flex-wrap justify-end gap-3">
          <Footer
            stage={stage}
            failures={failed.length}
            confirmLabel={confirmLabel}
            danger={danger}
            blocked={blocked}
            onStart={() => void start()}
            onClose={onClose}
          />
        </div>
      </div>
    </Dialog>
  )
}
