import { Hourglass } from 'lucide-react'
import { Card } from '@/components/atoms/Card'
import { EmptyState } from '@/components/molecules/EmptyState'
import { PageHeader } from '@/components/molecules/PageHeader'
import { messages } from '@/i18n/es-EC'
import type { Section } from '@/navigation/types'
import { usePageTitle } from './usePageTitle'

/** A section that has no screen yet: it says what it will bring and with which module it is turned on. */
export function ComingSoonPage({ section }: { section: Section }) {
  usePageTitle(section.label)
  return (
    <>
      <PageHeader title={section.label} />
      <Card>
        <EmptyState icon={Hourglass} title={messages.comingSoon.body}>
          {`Traerá: ${section.description}`}
          {section.requiresModule ? ` Se activa con el módulo ${section.requiresModule} de su plan.` : ''}
        </EmptyState>
      </Card>
    </>
  )
}
