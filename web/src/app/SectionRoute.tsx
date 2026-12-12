import { useParams } from 'react-router'
import { messages } from '@/i18n/es-EC'
import { SECTIONS } from '@/navigation/catalog'
import { buildNavigation } from '@/navigation/roleNavigation'
import type { Section } from '@/navigation/types'
import { ComingSoonPage } from '@/pages/ComingSoonPage'
import { ForbiddenPage, NotFoundPage } from '@/pages/StatusPages'
import { useWorkspace } from './workspaceContext'

function SectionScreen({ section }: { section: Section }) {
  const Page = section.page
  return Page ? <Page /> : <ComingSoonPage section={section} />
}

/** Opens a section only if the active role has it. */
export function SectionRoute() {
  const { sectionPath } = useParams()
  const { navigation, roles, activeModules, modulesLoading } = useWorkspace()

  const section = navigation.sections.find((s) => s.path === sectionPath)
  if (section) return <SectionScreen section={section} />

  const known = SECTIONS.find((s) => s.path === sectionPath)
  if (!known) return <NotFoundPage />
  // A section of an optional module cannot be refused before the modules are known.
  if (known.requiresModule && modulesLoading) return <p role="status">{messages.loading.page}</p>

  const allowedByOtherRole = roles.some((role) =>
    buildNavigation(role, activeModules).sections.some((s) => s.path === sectionPath),
  )
  return <ForbiddenPage allowedByOtherRole={allowedByOtherRole} />
}
