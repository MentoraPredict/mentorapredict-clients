import { ChevronDown, Settings, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef, type KeyboardEvent } from 'react'
import { useDisclosure } from './useDisclosure'

export interface ActionItem {
  id: string
  label: string
  icon?: LucideIcon
  onSelect?: () => void
  /** A destructive action, drawn in red and set apart from the others. */
  danger?: boolean
  /** Why the action cannot be used yet. The item is shown, so the person knows it exists, but it does nothing. */
  unavailable?: string
}

/**
 * The "Acciones" menu of a record, as in Odoo. The actions that the service does not offer yet are shown
 * dimmed and say why; they stay focusable so that a screen reader can read the reason.
 */
export function ActionsMenu({ items, label = 'Acciones' }: { items: readonly ActionItem[]; label?: string }) {
  const { open, setOpen, containerRef, triggerRef } = useDisclosure()
  const panelId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
  }, [open])

  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = [...(panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    const at = buttons.indexOf(document.activeElement as HTMLElement)
    const target =
      event.key === 'ArrowDown' ? (at + 1) % buttons.length
      : event.key === 'ArrowUp' ? (at - 1 + buttons.length) % buttons.length
      : event.key === 'Home' ? 0
      : event.key === 'End' ? buttons.length - 1
      : null
    if (target === null) return
    event.preventDefault()
    buttons[target]?.focus()
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-11 items-center gap-2 rounded-control border border-control bg-sheet px-4 py-2 text-sm font-semibold hover:bg-canvas"
      >
        <Settings className="size-4" aria-hidden="true" />
        {label}
        <ChevronDown className="size-4 text-ink-soft" aria-hidden="true" />
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="menu"
          aria-label={label}
          tabIndex={-1}
          onKeyDown={move}
          className="absolute right-0 z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-card border border-line bg-sheet py-1 shadow-lg"
        >
          {items.map(({ id, label: text, icon: Icon, onSelect, danger, unavailable }) => (
            <div key={id} className={danger ? 'mt-1 border-t border-line pt-1' : ''}>
              <button
                type="button"
                role="menuitem"
                aria-disabled={unavailable ? true : undefined}
                onClick={() => {
                  if (unavailable) return
                  setOpen(false)
                  triggerRef.current?.focus()
                  onSelect?.()
                }}
                className={`flex min-h-11 w-full items-start gap-3 px-4 py-2 text-left text-sm ${
                  unavailable ? 'cursor-not-allowed text-ink-soft' : danger ? 'text-danger hover:bg-danger-soft' : 'hover:bg-canvas'
                }`}
              >
                {Icon && <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
                <span className="flex flex-col">
                  <span className="font-semibold">{text}</span>
                  {unavailable && <span className="text-xs font-normal">{unavailable}</span>}
                </span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
