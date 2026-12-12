import { isBaseRole, type BaseRole, type InstitutionRole } from './roles'
import type { SectionId } from './sections'

interface RoleNavigation {
  /** Applications of the launcher, in order. */
  sections: SectionId[]
}

export const ROLE_NAVIGATION: Record<BaseRole, RoleNavigation> = {
  ADM: { sections: ['home', 'users', 'access-methods', 'settings', 'integrations', 'billing', 'audit', 'help'] },
  AUT: { sections: ['home', 'dashboard', 'approvals', 'reports', 'help'] },
  SEC: { sections: ['home', 'enrollment', 'documents', 'help'] },
  INS: { sections: ['home', 'tardiness', 'justifications', 'referrals', 'help'] },
  DOC: { sections: ['home', 'classrooms', 'attendance', 'grades', 'announcements', 'help'] },
  EST: { sections: ['home', 'classrooms', 'attendance', 'my-grades', 'notices', 'ask-help', 'help'] },
  REP: { sections: ['home', 'family', 'report-card', 'attendance', 'messages', 'help'] },
  DEC: { sections: ['home', 'inbox', 'cases', 'agenda', 'messages', 'help'] },
  FIN: { sections: ['home', 'fee-concepts', 'obligations', 'payments', 'reconciliation', 'receipts', 'help'] },
  CTE: { sections: ['home', 'area-projects', 'internships', 'technical-students', 'competencies', 'help'] },
}

/** The permissions of a custom role are not in the token, so it only gets the common sections. */
const CUSTOM_NAVIGATION: RoleNavigation = { sections: ['home', 'help'] }

/** Modules that cannot be turned off (DOC-UXD-02, section 4). */
const ALWAYS_ACTIVE = ['MOD-01', 'MOD-03', 'MOD-04', 'MOD-14']

/** The sections of a catalogue that a role sees, in its order, with the modules of the plan. */
export function sectionsOfRole<T extends { id: string; requiresModule?: string }>(
  catalogue: readonly T[],
  role: InstitutionRole,
  activeModules: readonly string[],
): T[] {
  const definition = isBaseRole(role) ? ROLE_NAVIGATION[role] : CUSTOM_NAVIGATION
  const modules = new Set([...ALWAYS_ACTIVE, ...activeModules])
  return definition.sections
    .map((id) => catalogue.find((section) => section.id === id))
    .filter((section): section is T => !!section && (!section.requiresModule || modules.has(section.requiresModule)))
}
