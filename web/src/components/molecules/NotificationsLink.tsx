import { Bell } from 'lucide-react'
import { NavLink } from 'react-router'
import { messages } from '@/i18n/es-EC'

/** The bell of the header, next to the user menu (DOC-UXD-02, section 5.1). */
export function NotificationsLink() {
  return (
    <NavLink
      to="/notificaciones"
      aria-label={messages.notifications.title}
      title={messages.notifications.title}
      className={({ isActive }) =>
        `flex size-11 shrink-0 items-center justify-center rounded-control ${isActive ? 'bg-brand-soft text-brand' : 'text-ink-soft hover:bg-canvas'}`
      }
    >
      <Bell className="size-5" aria-hidden="true" />
    </NavLink>
  )
}
