import type { BaseRole, InstitutionRole } from '@/auth/roles'
import { isBaseRole } from '@/auth/roles'
import { SECTIONS, type SectionId } from './catalog'
import type { Section } from './types'

interface RoleNavigation {
  /** Sidebar, in order. */
  sections: SectionId[]
  /** Bottom bar of small screens (DOC-UXD-02, section 5.2). The rest goes under "Más". */
  mobile?: SectionId[]
}

export const ROLE_NAVIGATION: Record<BaseRole, RoleNavigation> = {
  ADM: { sections: ['home', 'users', 'access-methods', 'settings', 'integrations', 'billing', 'audit', 'help'] },
  AUT: { sections: ['home', 'dashboard', 'approvals', 'reports', 'help'] },
  SEC: { sections: ['home', 'enrollment', 'documents', 'help'] },
  INS: {
    sections: ['home', 'tardiness', 'justifications', 'referrals', 'help'],
    mobile: ['home', 'tardiness', 'justifications', 'referrals'],
  },
  DOC: {
    sections: ['home', 'classrooms', 'attendance', 'grades', 'announcements', 'help'],
    mobile: ['classrooms', 'attendance', 'grades', 'announcements'],
  },
  EST: {
    sections: ['home', 'classrooms', 'my-grades', 'notices', 'ask-help', 'help'],
    mobile: ['classrooms', 'my-grades', 'notices', 'ask-help'],
  },
  REP: {
    sections: ['home', 'family', 'report-card', 'attendance', 'messages', 'help'],
    mobile: ['family', 'report-card', 'attendance', 'messages'],
  },
  DEC: {
    sections: ['home', 'inbox', 'cases', 'agenda', 'messages', 'help'],
    mobile: ['inbox', 'cases', 'agenda', 'messages'],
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
  mobile: Section[]
  /** Sections that do not fit in the bottom bar. */
  more: Section[]
}

export function buildNavigation(
  role: InstitutionRole,
  activeModules: readonly string[],
): Navigation {
  const definition = isBaseRole(role) ? ROLE_NAVIGATION[role] : CUSTOM_NAVIGATION
  const modules = new Set([...ALWAYS_ACTIVE, ...activeModules])

  const resolve = (ids: SectionId[]) =>
    ids
      .map((id) => SECTIONS.find((section) => section.id === id))
      .filter(
        (section): section is (typeof SECTIONS)[number] =>
          !!section && (!section.requiresModule || modules.has(section.requiresModule)),
      )

  const sections: Section[] = resolve(definition.sections)
  const mobile: Section[] = definition.mobile ? resolve(definition.mobile) : sections.slice(0, 4)
  return { sections, mobile, more: sections.filter((section) => !mobile.includes(section)) }
}
