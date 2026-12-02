import { LayoutGrid, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { NavItem } from '@/components/molecules/NavItem'
import { messages } from '@/i18n/es-EC'
import type { AppPage, Section } from '@/navigation/types'

interface SideNavProps {
  app: Section
  pages: readonly AppPage[]
  /** The help, in the same place in every application (WCAG 3.2.6). */
  help?: Section
  collapsed: boolean
  onToggle(): void
}

/** The options of one application, with the way back to the launcher. */
export function SideNav({ app, pages, help, collapsed, onToggle }: SideNavProps) {
  const layout = collapsed ? 'rail' : 'side'
  const AppIcon = app.icon
  const toggleLabel = collapsed ? messages.nav.expand : messages.nav.collapse
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose

  return (
    <nav
      aria-label={`${messages.nav.options} ${app.label}`}
      className={`sticky top-16 hidden h-[calc(100dvh-4rem)] shrink-0 flex-col gap-3 overflow-y-auto border-r border-line bg-sheet p-3 md:flex ${collapsed ? 'w-[4.3125rem]' : 'w-64'}`}
    >
      <NavItem to="/" end label={messages.nav.apps} icon={LayoutGrid} layout={layout} />
      <div className="border-t border-line pt-3">
        <p title={collapsed ? app.label : undefined} className={`flex items-center gap-3 font-bold ${collapsed ? 'justify-center' : 'px-3'}`}>
          <AppIcon className="size-5 shrink-0 text-brand" aria-hidden="true" />
          <span className={collapsed ? 'sr-only' : ''}>{app.label}</span>
        </p>
      </div>
      <ul className="flex flex-col gap-1">
        {pages.map((page) => (
          <li key={page.path}>
            <NavItem
              to={page.path ? `/${app.path}/${page.path}` : `/${app.path}`}
              end={page.path === ''}
              label={page.label}
              icon={page.icon}
              note={page.preview ? messages.nav.preview : undefined}
              layout={layout}
            />
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-1 border-t border-line pt-3">
        {help && <NavItem to={`/${help.path}`} label={help.label} icon={help.icon} layout={layout} />}
        <button
          type="button"
          onClick={onToggle}
          title={collapsed ? toggleLabel : undefined}
          className={`flex min-h-11 shrink-0 items-center gap-3 rounded-control text-sm text-ink-soft hover:bg-canvas hover:text-ink ${collapsed ? 'w-11 justify-center' : 'px-3'}`}
        >
          <ToggleIcon className="size-5 shrink-0" aria-hidden="true" />
          <span className={collapsed ? 'sr-only' : ''}>{toggleLabel}</span>
        </button>
      </div>
    </nav>
  )
}
