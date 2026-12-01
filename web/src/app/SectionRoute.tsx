import { useParams } from 'react-router'
import type { AppConfig } from '@/config/env'
import { SECTIONS } from '@/navigation/catalog'
import { buildNavigation } from '@/navigation/roleNavigation'
import type { Section } from '@/navigation/types'
import { ComingSoonPage } from '@/pages/ComingSoonPage'
import { ForbiddenPage, NotFoundPage } from '@/pages/StatusPages'
import { usePageTitle } from '@/pages/usePageTitle'
import { useWorkspace } from './workspaceContext'

function SectionScreen({ section }: { section: Section }) {
  usePageTitle(section.label)
  const Page = section.page
  return Page ? <Page /> : <ComingSoonPage section={section} />
}

/** Opens a section only if the active role has it. */
export function SectionRoute({ config }: { config: AppConfig }) {
  const { sectionPath } = useParams()
  const { navigation, roles } = useWorkspace()

  const section = navigation.sections.find((s) => s.path === sectionPath)
  if (section) return <SectionScreen section={section} />

  if (!SECTIONS.some((s) => s.path === sectionPath)) return <NotFoundPage />

  const allowedByOtherRole = roles.some((role) =>
    buildNavigation(role, config.activeModules).sections.some((s) => s.path === sectionPath),
  )
  return <ForbiddenPage allowedByOtherRole={allowedByOtherRole} />
}
