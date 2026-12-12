import { Badge } from '@/components/atoms/Badge'
import { Card } from '@/components/atoms/Card'
import { messages } from '@/i18n/es-EC'
import type { Section } from '@/navigation/types'
import { usePageTitle } from './usePageTitle'

export function ComingSoonPage({ section }: { section: Section }) {
  usePageTitle(section.label)
  return (
    <>
      <h1 className="text-3xl font-bold">{section.label}</h1>
      <Card className="flex flex-col items-start gap-3 p-6">
        <Badge>{messages.comingSoon.badge}</Badge>
        <p>{section.description}</p>
        <p className="text-ink-soft">{messages.comingSoon.body}</p>
      </Card>
    </>
  )
}
