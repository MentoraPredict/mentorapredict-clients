import { NavLink } from 'react-router'
import type { Section } from '@/navigation/types'

const layouts = {
  side: 'flex min-h-11 items-center gap-3 rounded-control px-3 py-2 text-sm',
  bottom: 'flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 text-center text-xs',
}

interface NavItemProps {
  section: Section
  layout?: keyof typeof layouts
  onNavigate?: () => void
}

export function NavItem({ section, layout = 'side', onNavigate }: NavItemProps) {
  const Icon = section.icon
  return (
    <NavLink
      to={`/${section.path}`}
      end={section.path === ''}
      onClick={onNavigate}
      // The active item changes weight and background, not only color (WCAG 1.4.1).
      className={({ isActive }) =>
        `${layouts[layout]} ${isActive ? 'bg-brand-soft font-bold text-brand' : 'text-ink-soft hover:bg-canvas hover:text-ink'}`
      }
    >
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <span>{section.label}</span>
    </NavLink>
  )
}
