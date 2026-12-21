import { Link } from 'react-router'
import { messages } from '@/i18n/es-EC'
import type { Section } from '@/navigation/types'

/**
 * An application of the home page. Every one has the same size: a long name or description is cut
 * instead of making its card taller. On wide screens it shows its description; on small ones only the
 * name, in a compact row. "Coming soon" is always one line, at the end.
 */
export function AppTile({ section }: { section: Section }) {
  const Icon = section.icon
  return (
    <Link
      to={`/${section.path}`}
      className="flex h-14 items-center gap-3 rounded-card border border-line bg-sheet px-3 shadow-sm transition-colors hover:border-brand hover:bg-brand-soft sm:h-24 sm:gap-3.5 sm:px-3.5"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-brand-soft text-brand sm:size-11 sm:rounded-dialog">
        <Icon className="size-5 sm:size-6" aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="line-clamp-1 font-semibold">{section.label}</span>
        <span className="hidden line-clamp-2 text-sm text-ink-soft sm:block">{section.description}</span>
      </span>
      {!section.page && <span className="ml-auto shrink-0 text-xs font-semibold whitespace-nowrap text-ink-soft">{messages.comingSoon.badge}</span>}
    </Link>
  )
}
