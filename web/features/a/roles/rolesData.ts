import {
  groupCatalogue,
  permissionLabel,
  permissionsOfRole,
  scopesOf,
  scopeText,
} from '@mentorapredict/core/identity/permissionGroups'
import { ACTIONS, ACTION_LABELS } from '@mentorapredict/core/identity/permissionTexts'
import { INSTITUTION_ROLES, isBaseRole } from '@/auth/roles'
import type { Role } from '../identity/api'

/** A role of the list: one of the platform or one that the institution made. */
export interface RoleItem {
  /** What the address uses: the code of a base role, the identifier of a custom one. */
  key: string
  name: string
  kind: 'base' | 'custom'
  permissions: string[]
}

export const KIND_TEXTS = { base: 'Base', custom: 'Personalizado' } as const

/** The base roles first, in the order of the catalogue of roles, and then the custom ones by name. */
export function roleItems(custom: readonly Role[]): RoleItem[] {
  const base = Object.entries(INSTITUTION_ROLES).map(
    ([code, name]): RoleItem => ({ key: code, name, kind: 'base', permissions: permissionsOfRole(code) }),
  )
  const own = custom
    .map((role): RoleItem => ({ key: role.id, name: role.name, kind: 'custom', permissions: role.permissions }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
  return [...base, ...own]
}

/** One line of the table of permissions of a role: a resource and what the role may do with it. */
export interface PermissionRow {
  id: string
  service: string
  resource: string
  /** The actions, with the scope when the role is a base one. */
  actions: string[]
}

/** The whole catalogue, with no role: every resource and what can be done with it. */
export const cataloguePermissionRows = (codes: readonly string[]): PermissionRow[] =>
  permissionRows({ key: '', name: '', kind: 'custom', permissions: [...codes] })

export function permissionRows(role: RoleItem): PermissionRow[] {
  const { groups, others } = groupCatalogue(role.permissions)
  const rows = groups.flatMap((group) =>
    group.resources.map(
      (resource): PermissionRow => ({
        id: resource.id,
        service: group.label,
        resource: resource.label,
        actions: ACTIONS.flatMap((action) => {
          const code = resource.codes[action]
          if (!code) return []
          return [isBaseRole(role.key) ? `${ACTION_LABELS[action]} · ${scopeText(scopesOf(role.key, code))}` : ACTION_LABELS[action]]
        }),
      }),
    ),
  )
  return [
    ...rows,
    ...others.map((code): PermissionRow => ({ id: code, service: 'Otros', resource: code, actions: [permissionLabel(code)] })),
  ]
}
