import { PERMISSIONS, type Scope } from './permissionCatalogue'
import { ACTION_LABELS, ACTIONS, RESOURCE_LABELS, SCOPE_LABELS, SERVICE_LABELS, type Action } from './permissionTexts'

/** One resource with the code of each action that the catalogue has for it. */
export interface ResourceRow {
  /** `<service>.<resource>` */
  id: string
  label: string
  codes: Readonly<Partial<Record<Action, string>>>
}

export interface ServiceGroup {
  id: string
  label: string
  resources: ResourceRow[]
}

export interface GroupedCatalogue {
  groups: ServiceGroup[]
  /** Codes that do not follow `<service>.<resource>.<action>` with a known action. */
  others: string[]
}

const isAction = (value: string): value is Action => (ACTIONS as readonly string[]).includes(value)

const collator = new Intl.Collator('es')

/** Groups the codes of the catalogue by service and resource, to show a box for each action. */
export function groupCatalogue(codes: readonly string[]): GroupedCatalogue {
  const services = new Map<string, Map<string, Partial<Record<Action, string>>>>()
  const others: string[] = []
  for (const code of codes) {
    const [service, resource, action, ...rest] = code.split('.')
    if (!service || !resource || !action || rest.length > 0 || !isAction(action)) {
      others.push(code)
      continue
    }
    const resources = services.get(service) ?? new Map<string, Partial<Record<Action, string>>>()
    resources.set(resource, { ...resources.get(resource), [action]: code })
    services.set(service, resources)
  }
  const groups = [...services].map(([service, resources]) => ({
    id: service,
    label: SERVICE_LABELS[service] ?? service,
    resources: [...resources].map(([resource, byAction]) => ({
      id: `${service}.${resource}`,
      label: RESOURCE_LABELS[`${service}.${resource}`] ?? resource,
      codes: byAction,
    })),
  }))
  for (const group of groups) group.resources.sort((a, b) => collator.compare(a.label, b.label))
  groups.sort((a, b) => collator.compare(a.label, b.label))
  return { groups, others: others.sort((a, b) => collator.compare(a, b)) }
}

/** The text of one permission, for places where the code is shown alone. */
export function permissionLabel(code: string): string {
  const [service, resource, action] = code.split('.')
  const resourceLabel = RESOURCE_LABELS[`${service}.${resource}`]
  if (!action || !isAction(action) || !resourceLabel) return code
  return `${ACTION_LABELS[action]}: ${resourceLabel.toLowerCase()}`
}

export type Level = 'none' | 'reader' | 'operator' | 'manager' | 'custom'

const LEVEL_ACTIONS: Readonly<Record<'reader' | 'operator' | 'manager', readonly Action[]>> = {
  reader: ['read'],
  operator: ['read', 'create', 'update'],
  manager: ['read', 'create', 'update', 'delete'],
}

/** The actions that a level ticks. Approving and revoking are always ticked on their own. */
const LEVELLED: readonly Action[] = LEVEL_ACTIONS.manager

const levelCodes = (row: ResourceRow, actions: readonly Action[]) =>
  actions.flatMap((action) => row.codes[action] ?? [])

/** The level that describes what is ticked in a resource, or `custom` if none does. */
export function levelOf(row: ResourceRow, selected: ReadonlySet<string>): Level {
  const ticked = levelCodes(row, LEVELLED).filter((code) => selected.has(code))
  if (ticked.length === 0) return 'none'
  for (const level of ['reader', 'operator', 'manager'] as const) {
    const expected = levelCodes(row, LEVEL_ACTIONS[level])
    if (expected.length === ticked.length && expected.every((code) => selected.has(code))) return level
  }
  return 'custom'
}

/** What is ticked after choosing a level. Approving and revoking stay as they were. */
export function withLevel(row: ResourceRow, selected: ReadonlySet<string>, level: Level): Set<string> {
  const next = new Set(selected)
  if (level === 'custom') return next
  for (const code of levelCodes(row, LEVELLED)) next.delete(code)
  if (level !== 'none') for (const code of levelCodes(row, LEVEL_ACTIONS[level])) next.add(code)
  return next
}

const SCOPE_ORDER: readonly Scope[] = ['i', 'c', 't', 'h', 'p', 'b', 'g']
const info = new Map(PERMISSIONS.map((permission) => [permission.code, permission]))

/** The widest scopes that any base role has for a permission: no grant goes beyond them. */
export const ceilingOf = (code: string): readonly Scope[] => info.get(code)?.ceiling ?? []

/** Scopes of a base role for a permission, empty if the role does not have it. */
export const scopesOf = (role: string, code: string): readonly Scope[] => info.get(code)?.roles[role] ?? []

export const scopeText = (scopes: readonly Scope[]) =>
  SCOPE_ORDER.filter((scope) => scopes.includes(scope))
    .map((scope) => SCOPE_LABELS[scope])
    .join(', ')

/** Permissions of a base role, in the order of the catalogue. */
export const permissionsOfRole = (role: string): string[] =>
  PERMISSIONS.filter((permission) => permission.roles[role]).map((permission) => permission.code)

/** The permissions that a custom role may hold (sensitive data is only for the base role DEC). */
export const customRoleCatalogue = (): string[] =>
  PERMISSIONS.filter((permission) => permission.custom).map((permission) => permission.code)
