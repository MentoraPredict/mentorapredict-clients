import { Ellipsis, LayoutGrid } from 'lucide-react'
import { useId } from 'react'
import { NavItem } from '@/components/molecules/NavItem'
import { useDisclosure } from '@/components/molecules/useDisclosure'
import { messages } from '@/i18n/es-EC'
import type { AppPage, Section } from '@/navigation/types'

/** Options of the application that fit next to the way back. The rest goes under "Más". */
const VISIBLE = 3

/** The side bar of small screens (DOC-UXD-02, section 5.2). */
interface BottomNavProps {
  app: Section
  pages: readonly AppPage[]
  /** The help, always the last entry under "Más" (WCAG 3.2.6). */
  help?: Section
}

export function BottomNav({ app, pages, help }: BottomNavProps) {
  const { open, setOpen, containerRef, triggerRef } = useDisclosure()
  const panelId = useId()
  const fits = pages.length <= VISIBLE ? pages.length : VISIBLE - 1
  const more = pages.slice(fits)

  const item = (page: AppPage, layout: 'side' | 'bottom') => (
    <NavItem
      to={page.path ? `/${app.path}/${page.path}` : `/${app.path}`}
      end={page.path === ''}
      label={page.label}
      icon={page.icon}
      note={page.preview ? messages.nav.preview : undefined}
      layout={layout}
      onNavigate={() => setOpen(false)}
    />
  )

  return (
    <nav
      aria-label={`${messages.nav.options} ${app.label}`}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div ref={containerRef}>
        {open && (
          <ul id={panelId} className="max-h-[60dvh] overflow-y-auto border-b border-line p-3">
            {more.map((page) => (
              <li key={page.path}>{item(page, 'side')}</li>
            ))}
            {help && (
              <li>
                <NavItem to={`/${help.path}`} label={help.label} icon={help.icon} onNavigate={() => setOpen(false)} />
              </li>
            )}
          </ul>
        )}
        <ul className="flex">
          <li className="min-w-0 flex-1">
            <NavItem to="/" end label={messages.nav.apps} icon={LayoutGrid} layout="bottom" />
          </li>
          {pages.slice(0, fits).map((page) => (
            <li key={page.path} className="min-w-0 flex-1">
              {item(page, 'bottom')}
            </li>
          ))}
          {(more.length > 0 || help) && (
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
