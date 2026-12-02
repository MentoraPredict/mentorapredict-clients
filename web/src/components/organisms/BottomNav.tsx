import { Ellipsis } from 'lucide-react'
import { useId } from 'react'
import { NavItem } from '@/components/molecules/NavItem'
import { useDisclosure } from '@/components/molecules/useDisclosure'
import { messages } from '@/i18n/es-EC'
import type { Section } from '@/navigation/types'

export function BottomNav({ sections, more }: { sections: Section[]; more: Section[] }) {
  const { open, setOpen, containerRef, triggerRef } = useDisclosure()
  const panelId = useId()

  return (
    <nav
      aria-label={messages.nav.main}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div ref={containerRef}>
        {open && (
          <ul id={panelId} className="max-h-[60dvh] overflow-y-auto border-b border-line p-3">
            {more.map((section) => (
              <li key={section.id}>
                <NavItem section={section} onNavigate={() => setOpen(false)} />
              </li>
            ))}
          </ul>
        )}
        <ul className="flex">
          {sections.map((section) => (
            <li key={section.id} className="min-w-0 flex-1">
              <NavItem section={section} layout="bottom" onNavigate={() => setOpen(false)} />
            </li>
          ))}
          {more.length > 0 && (
            <li className="min-w-0 flex-1">
              <button
                ref={triggerRef}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen(!open)}
                className="flex min-h-14 w-full flex-col items-center justify-center gap-1 text-xs text-ink-soft"
              >
                <Ellipsis className="size-5" aria-hidden="true" />
                {messages.nav.more}
              </button>
            </li>
          )}
        </ul>
      </div>
    </nav>
  )
}
