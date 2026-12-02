import type { AccessClaims } from './claims'

/** Role codes of the catalogue (roles-v1.md in mentorapredict-services). */
export const INSTITUTION_ROLES = {
  ADM: 'Administrador de la institución',
  AUT: 'Autoridad',
  SEC: 'Secretaría',
  INS: 'Inspector',
  DOC: 'Docente',
  EST: 'Estudiante',
  REP: 'Representante legal',
  DEC: 'Consejería estudiantil (DECE)',
  FIN: 'Personal financiero',
  CTE: 'Coordinación de Bachillerato Técnico',
} as const

export type BaseRole = keyof typeof INSTITUTION_ROLES
export type CustomRole = `CUSTOM:${string}`
export type InstitutionRole = BaseRole | CustomRole

const PLATFORM_ROLES = ['PLT_ADMIN', 'PLT_SUPPORT', 'PLT_REGULATORY']
const CUSTOM_ROLE = /^CUSTOM:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export const isBaseRole = (role: string): role is BaseRole =>
  Object.hasOwn(INSTITUTION_ROLES, role)

const isCustomRole = (role: string): role is CustomRole => CUSTOM_ROLE.test(role)

/** The token does not carry the display name of a custom role. */
export const roleLabel = (role: InstitutionRole) =>
  isBaseRole(role) ? INSTITUTION_ROLES[role] : 'Rol personalizado'

export type Access =
  | { kind: 'institution'; roles: InstitutionRole[] }
  /** Platform consoles are a separate application (DOC-A-UXD-02, section 3). */
  | { kind: 'platform' }
  | { kind: 'none' }

export function resolveAccess({ roles, tid }: AccessClaims): Access {
  const base = (Object.keys(INSTITUTION_ROLES) as BaseRole[]).filter((r) => roles.includes(r))
  const usable: InstitutionRole[] = [...base, ...roles.filter(isCustomRole)]

  // Institution routes need exactly one institution (tid). Without it, nothing is granted.
  if (tid && usable.length > 0) return { kind: 'institution', roles: usable }
  if (roles.some((role) => PLATFORM_ROLES.includes(role))) return { kind: 'platform' }
  return { kind: 'none' }
}
