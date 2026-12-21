import { Button } from '@/components/atoms/Button'

interface SaveButtonsProps {
  /** There is something to save. The buttons only exist then, as in Odoo. */
  dirty: boolean
  /** The save is in progress. */
  sending?: boolean
  onSave?: () => void
  onDiscard: () => void
  /** The id of a `<form>` that "Guardar" submits, for a form that is somewhere else on the page. */
  form?: string
  /** What the main button says. By default, "Guardar". */
  saveLabel?: string
  /** The save cannot be pressed now, for example while a confirmation is open. */
  disabled?: boolean
}

/**
 * "Guardar" and "Descartar", the same on every screen that edits something. They are drawn in front of the
 * breadcrumbs (see `SaveActions`) and only when there is something to save. A screen whose form is elsewhere
 * gives the id of the form, and the button submits it.
 */
export function SaveButtons({ dirty, sending = false, onSave, onDiscard, form, saveLabel = 'Guardar', disabled = false }: SaveButtonsProps) {
  if (!dirty) return null
  return (
    <>
      {form ? (
        <Button type="submit" form={form} busy={sending} disabled={disabled}>
          {sending ? 'Guardando…' : saveLabel}
        </Button>
      ) : (
        <Button onClick={onSave} busy={sending} disabled={disabled}>
          {sending ? 'Guardando…' : saveLabel}
        </Button>
      )}
      <Button variant="secondary" onClick={onDiscard} disabled={sending}>
        Descartar
      </Button>
    </>
  )
}
