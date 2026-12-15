import { X } from 'lucide-react'
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/atoms/Button'
import { messages } from '@/i18n/es-EC'

/** The dialogs that are open, the last one on top. Only that one answers to Escape. */
const open: string[] = []
let scrollLocks = 0
let bodyOverflow = ''

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

interface DialogProps {
  title: string
  /** The width: `xl` for a text to compare, `lg` for a form, `md` for a short list of options. */
  size?: 'md' | 'lg' | 'xl'
  /** The "Listo" button at the foot. A dialog with its own buttons turns it off. */
  footer?: boolean
  onClose: () => void
  children: ReactNode
}

/**
 * A window over the page, with the page blurred and darkened behind it. Each dialog brings its own
 * veil, so when one opens another the veils add up: the more dialogs, the darker the background.
 * Escape, the veil and the buttons close the one on top; the focus stays inside and goes back to
 * where it was when the dialog closes.
 */
export function Dialog({ title, size = 'md', footer = true, onClose, children }: DialogProps) {
  const id = useId()
  const titleId = `${id}-title`
  const panelRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  // The latest function, without making the effect below start again on each render.
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null
    open.push(id)
    if (scrollLocks++ === 0) {
      bodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    ;(bodyRef.current?.querySelector<HTMLElement>(FOCUSABLE) ?? panelRef.current)?.focus()

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && open.at(-1) === id) {
        event.stopPropagation()
        closeRef.current()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      open.splice(open.indexOf(id), 1)
      if (--scrollLocks === 0) document.body.style.overflow = bodyOverflow
      if (before?.isConnected) before.focus()
    }
  }, [id])

  // Tab goes around inside the dialog.
  const keepFocusInside = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return
    const items = [...(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
    const first = items[0]
    const last = items.at(-1)
    if (!first || !last) return
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div aria-hidden="true" className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" onClick={onClose} />
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the dialog keeps the Tab key inside, as the pattern of the WAI-ARIA asks. */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={keepFocusInside}
        className={`relative flex max-h-[calc(100dvh-2rem)] w-full ${size === 'xl' ? 'max-w-4xl' : size === 'lg' ? 'max-w-2xl' : 'max-w-md'} flex-col rounded-dialog border border-line bg-sheet shadow-xl`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h2 id={titleId} className="text-lg font-bold">
            {title}
          </h2>
          <button
            type="button"
            aria-label={messages.dialog.close}
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-control hover:bg-canvas"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div ref={bodyRef} className="overflow-y-auto px-5 py-4">
          {children}
        </div>
        {footer && (
          <div className="flex justify-end border-t border-line px-5 py-3">
            <Button onClick={onClose}>{messages.dialog.done}</Button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
