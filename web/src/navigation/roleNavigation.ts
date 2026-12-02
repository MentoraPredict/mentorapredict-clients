import type { BaseRole, InstitutionRole } from '@/auth/roles'
import { isBaseRole } from '@/auth/roles'
import { SECTIONS, type SectionId } from './catalog'
import type { Section } from './types'

interface RoleNavigation {
  /** Applications of the launcher, in order. */
  sections: SectionId[]
}

export const ROLE_NAVIGATION: Record<BaseRole, RoleNavigation> = {
  ADM: { sections: ['home', 'users', 'access-methods', 'settings', 'integrations', 'billing', 'audit', 'help'] },
  AUT: { sections: ['home', 'dashboard', 'approvals', 'reports', 'help'] },
  SEC: { sections: ['home', 'enrollment', 'documents', 'help'] },
  INS: {
    sections: ['home', 'tardiness', 'justifications', 'referrals', 'help'],
  },
  DOC: {
    sections: ['home', 'classrooms', 'attendance', 'grades', 'announcements', 'help'],
  },
  EST: {
    sections: ['home', 'classrooms', 'my-grades', 'notices', 'ask-help', 'help'],
  },
  REP: {
    sections: ['home', 'family', 'report-card', 'attendance', 'messages', 'help'],
  },
  DEC: {
    sections: ['home', 'inbox', 'cases', 'agenda', 'messages', 'help'],
  },
  FIN: { sections: ['home', 'fee-concepts', 'obligations', 'payments', 'reconciliation', 'receipts', 'help'] },
  CTE: { sections: ['home', 'area-projects', 'internships', 'technical-students', 'competencies', 'help'] },
}

/** The permissions of a custom role are not in the token, so it only gets the common sections. */
const CUSTOM_NAVIGATION: RoleNavigation = { sections: ['home', 'help'] }

/** Modules that cannot be turned off (DOC-UXD-02, section 4). */
const ALWAYS_ACTIVE = ['MOD-01', 'MOD-03', 'MOD-04', 'MOD-14']

export interface Navigation {
  sections: Section[]
}

export function buildNavigation(
  role: InstitutionRole,
  activeModules: readonly string[],
): Navigation {
  const definition = isBaseRole(role) ? ROLE_NAVIGATION[role] : CUSTOM_NAVIGATION
  const modules = new Set([...ALWAYS_ACTIVE, ...activeModules])

  const sections: Section[] = definition.sections
    .map((id) => SECTIONS.find((section) => section.id === id))
    .filter(
      (section): section is (typeof SECTIONS)[number] =>
        !!section && (!section.requiresModule || modules.has(section.requiresModule)),
    )

  return { sections }
}
