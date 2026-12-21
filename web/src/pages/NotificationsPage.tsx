import { Bell } from 'lucide-react'
import { Card } from '@/components/atoms/Card'
import { EmptyState } from '@/components/molecules/EmptyState'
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
      <Card>
        <EmptyState icon={Bell} title={text.body}>
          Cuando estén disponibles, las novedades que requieran su atención aparecerán aquí.
        </EmptyState>
      </Card>
    </>
  )
}
