import type { ReactNode } from 'react'
import { Button } from '@/components/atoms/Button'
import { Dialog } from '@/components/molecules/Dialog'
import { TextDiff } from '@/components/molecules/TextDiff'

interface DiffDialogProps {
  title: string
  /** What is being compared and what happens if the person confirms. */
  lead: ReactNode
  /** The text that is applied now. */
  before: string
  /** The text that would be applied. */
  after: string
  confirmLabel: string
  onConfirm: () => void
  onClose: () => void
}

/**
 * The window that compares two texts of the changes of a view before one replaces the other: when going back
 * to an earlier version, and before saving what was typed in the code tab. Nothing changes until the person
 * confirms, so a wrong edit is seen first.
 */
export function ViewDiffDialog({ title, lead, before, after, confirmLabel, onConfirm, onClose }: DiffDialogProps) {
  return (
    <Dialog title={title} size="xl" footer={false} onClose={onClose}>
      <div className="flex min-w-0 flex-col gap-4">
        <p className="text-sm text-ink-soft">{lead}</p>
        <TextDiff before={before} after={after} label="Diferencias entre el texto aplicado y el nuevo" removedMeans="Se quita" addedMeans="Se agrega" />
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={onConfirm} disabled={before === after}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
