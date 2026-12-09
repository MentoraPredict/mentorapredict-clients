import { sectionsOfRole } from '@mentorapredict/core/navigation'
import type { InstitutionRole } from '@/auth/roles'
import { SECTIONS } from './catalog'
import type { Section } from './types'

export { ROLE_NAVIGATION } from '@mentorapredict/core/navigation'

export interface Navigation {
  sections: Section[]
}

export function buildNavigation(
  role: InstitutionRole,
  activeModules: readonly string[],
): Navigation {
  return { sections: sectionsOfRole<Section & { id: string }>(SECTIONS, role, activeModules) }
}
