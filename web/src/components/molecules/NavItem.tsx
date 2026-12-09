import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'

const layouts = {
  side: 'flex min-h-11 items-center gap-3 rounded-control px-3 py-2 text-sm',
  /** Collapsed side bar: only the icon. The text stays for screen readers. */
  rail: 'flex size-11 items-center justify-center rounded-control',
  bottom: 'flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 text-center text-xs',
}

interface NavItemProps {
  to: string
  /** True when only the exact address is this item. */
  end?: boolean
  label: string
  icon: LucideIcon
  note?: string
  layout?: keyof typeof layouts
  onNavigate?: () => void
}

export function NavItem({ to, end, label, icon: Icon, note, layout = 'side', onNavigate }: NavItemProps) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      title={layout === 'rail' ? label : undefined}
      // The active item changes weight and background, not only color (WCAG 1.4.1).
      className={({ isActive }) =>
        `${layouts[layout]} ${isActive ? 'bg-brand-soft font-bold text-brand' : 'text-ink-soft hover:bg-canvas hover:text-ink'}`
      }
    >
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <span className={layout === 'rail' ? 'sr-only' : ''}>
        {label}
        {note && layout === 'side' && <span className="block text-xs font-normal text-ink-soft">{note}</span>}
      </span>
    </NavLink>
  )
}
