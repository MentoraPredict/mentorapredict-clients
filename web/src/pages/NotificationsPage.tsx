import { Badge } from '@/components/atoms/Badge'
import { Card } from '@/components/atoms/Card'
import { PageHeader } from '@/components/molecules/PageHeader'
import { messages } from '@/i18n/es-EC'
import { usePageTitle } from './usePageTitle'

/** The notification centre of DOC-UXD-02 (section 12). It has no server contract yet. */
export function NotificationsPage() {
  const text = messages.notifications
  usePageTitle(text.title)

  return (
    <>
      <PageHeader title={text.title} lead={text.lead} />
      <Card className="flex flex-col items-start gap-3 p-6">
        <Badge>{messages.comingSoon.badge}</Badge>
        <p>{text.body}</p>
      </Card>
    </>
  )
}
