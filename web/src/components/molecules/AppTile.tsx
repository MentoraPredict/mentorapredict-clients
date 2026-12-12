import { Link } from 'react-router'
import { Badge } from '@/components/atoms/Badge'
import { messages } from '@/i18n/es-EC'
import type { Section } from '@/navigation/types'

export function AppTile({ section }: { section: Section }) {
  const Icon = section.icon
  return (
    <Link
      to={`/${section.path}`}
      className="flex h-full flex-col items-start gap-3 rounded-card border border-line bg-sheet p-4 shadow-sm transition-colors hover:border-brand"
    >
      <span className="flex size-12 items-center justify-center rounded-dialog bg-brand-soft text-brand">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <span className="font-semibold">{section.label}</span>
      <span className="text-sm text-ink-soft">{section.description}</span>
      {!section.page && <Badge>{messages.comingSoon.badge}</Badge>}
    </Link>
  )
}
