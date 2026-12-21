import { CircleHelp } from 'lucide-react'
import { useId } from 'react'
import { useDisclosure } from './useDisclosure'

interface HelpHintProps {
  text: string
  /** The edge of the "?" that the note lines up with: at the right of a screen it opens to the left. */
  align?: 'left' | 'right'
}

/** A "?" that opens a short explanation of the screen, so that the explanation does not take a line. */
export function HelpHint({ text, align = 'left' }: HelpHintProps) {
  const { open, setOpen, containerRef, triggerRef } = useDisclosure()
  const id = useId()
  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Ayuda sobre esta pantalla"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="flex size-11 items-center justify-center rounded-full text-ink-soft hover:bg-canvas hover:text-ink"
      >
        <CircleHelp className="size-5" aria-hidden="true" />
      </button>
      {open && (
        <p
          id={id}
          role="note"
          className={`absolute top-full ${align === 'right' ? 'right-0' : 'left-0'} z-20 mt-1 w-72 max-w-[80vw] rounded-card border border-line bg-sheet p-3 text-sm text-ink shadow-lg`}
        >
          {text}
        </p>
      )}
    </div>
  )
}
