import type { LucideIcon } from 'lucide-react'

export interface SmartButton {
  id: string
  label: string
  /** A number to show big, such as how many roles a user has. Without it, the icon is shown. */
  count?: number
  /** A short state in words, such as "Enlazada". It goes above the label, where the number would. */
  status?: string
  icon?: LucideIcon
  onClick: () => void
}

/**
 * A strip of buttons on top of a record, as the "smart buttons" of Odoo: each one tells at a glance how
 * much there is in a part of the record and takes the person to it. The strip is meant to sit at the top
 * edge of the sheet of the record, in a band that the screen draws.
 */
export function SmartButtons({ label, buttons }: { label: string; buttons: readonly SmartButton[] }) {
  return (
    <ul aria-label={label} className="flex flex-wrap divide-x divide-line">
      {buttons.map(({ id, label: text, count, status, icon: Icon, onClick }) => (
        <li key={id} className="flex min-w-36 flex-1 sm:flex-none">
          <button
            type="button"
            onClick={onClick}
            aria-label={count !== undefined ? `${count} ${text}` : status ? `${text}: ${status}` : text}
            className="flex min-h-14 w-full items-center gap-3 px-5 py-2 text-left hover:bg-brand-soft"
          >
            {Icon && (
              <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                <Icon className="size-5" />
              </span>
            )}
            <span className="flex flex-col leading-tight">
              {count !== undefined && <span className="text-xl font-bold text-brand">{count}</span>}
              {status && <span className="text-sm font-bold text-brand">{status}</span>}
              <span className="text-sm font-semibold">{text}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
