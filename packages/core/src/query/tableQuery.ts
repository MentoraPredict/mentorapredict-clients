/**
 * Search, filters and groupings of a list, as in the search bar of Odoo. It has no screen: the web
 * and the mobile app show the same state in their own way. A list is described once, with a
 * `SearchConfig`, and a `QueryState` says what the person chose.
 */

export interface SearchField<T> {
  id: string
  label: string
  text: (row: T) => string
}

export interface FilterOption<T> {
  id: string
  label: string
  /** Options of the same group are alternatives (or). Different groups all have to be true (and). */
  group: string
  test: (row: T) => boolean
}

export interface GroupOption<T> {
  id: string
  label: string
  /** The values of a row. A row with several values is in several groups; none, in "Sin valor". */
  keys: (row: T) => readonly string[]
  /** The text of a value, if it is not the value itself. */
  valueLabel?: (key: string) => string
}

export interface SearchConfig<T> {
  /** Where a text is looked for. A text without a field is looked for in all of them. */
  fields: readonly SearchField<T>[]
  filters?: readonly FilterOption<T>[]
  groups?: readonly GroupOption<T>[]
}

export interface TextSearch {
  /** Null looks in every field. */
  fieldId: string | null
  text: string
}

export interface QueryState {
  searches: readonly TextSearch[]
  filters: readonly string[]
  /** In the order of the choice: the first one is the outer group. */
  groupBy: readonly string[]
}

export const emptyQuery: QueryState = { searches: [], filters: [], groupBy: [] }

export const isEmptyQuery = (state: QueryState) =>
  state.searches.length === 0 && state.filters.length === 0 && state.groupBy.length === 0

/** Without accents or capital letters, so that "Maria" finds "María". */
export const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

const collator = new Intl.Collator('es', { numeric: true })

function matchesSearches<T>(row: T, fields: readonly SearchField<T>[], searches: readonly TextSearch[]) {
  // Texts on the same field are alternatives, as in Odoo; different fields all have to match.
  const byField = new Map<string | null, string[]>()
  for (const { fieldId, text } of searches) {
    const wanted = normalize(text)
    if (wanted) byField.set(fieldId, [...(byField.get(fieldId) ?? []), wanted])
  }
  for (const [fieldId, wanted] of byField) {
    const targets = fieldId === null ? fields : fields.filter((field) => field.id === fieldId)
    const haystacks = targets.map((field) => normalize(field.text(row)))
    if (!wanted.some((text) => haystacks.some((haystack) => haystack.includes(text)))) return false
  }
  return true
}

function matchesFilters<T>(row: T, filters: readonly FilterOption<T>[], active: readonly string[]) {
  const byGroup = new Map<string, FilterOption<T>[]>()
  for (const option of filters) {
    if (active.includes(option.id)) byGroup.set(option.group, [...(byGroup.get(option.group) ?? []), option])
  }
  return [...byGroup.values()].every((options) => options.some((option) => option.test(row)))
}

/** The rows that pass the texts and the filters. The groups do not remove any row. */
export function filterRows<T>(rows: readonly T[], config: SearchConfig<T>, state: QueryState): T[] {
  return rows.filter(
    (row) =>
      matchesSearches(row, config.fields, state.searches) &&
      matchesFilters(row, config.filters ?? [], state.filters),
  )
}

export interface GroupNode<T> {
  /** Unique in the tree, and the same after a new search: it is the path of the values. */
  id: string
  /** The name of the grouping, such as "Rol". */
  field: string
  label: string
  /** All the rows below, also in the subgroups. */
  count: number
  children: GroupNode<T>[]
  /** The rows of a last-level group; empty if it has subgroups. */
  rows: T[]
}

const NO_VALUE = 'Sin valor'

function build<T>(rows: readonly T[], options: readonly GroupOption<T>[], prefix: string): GroupNode<T>[] {
  const [option, ...rest] = options
  if (!option) return []
  const buckets = new Map<string, T[]>()
  for (const row of rows) {
    const keys = option.keys(row)
    for (const key of new Set(keys.length > 0 ? keys : [''])) buckets.set(key, [...(buckets.get(key) ?? []), row])
  }
  const nodes = [...buckets].map(([key, items]) => {
    const id = `${prefix}/${option.id}=${key}`
    return {
      key,
      node: {
        id,
        field: option.label,
        label: key === '' ? NO_VALUE : (option.valueLabel?.(key) ?? key),
        count: items.length,
        children: build(items, rest, id),
        rows: rest.length > 0 ? [] : items,
      },
    }
  })
  // "Sin valor" goes last.
  nodes.sort((a, b) => Number(a.key === '') - Number(b.key === '') || collator.compare(a.node.label, b.node.label))
  return nodes.map(({ node }) => node)
}

/** The options of a state, in the order chosen. An unknown id is ignored. */
export function activeGroups<T>(config: SearchConfig<T>, state: QueryState): GroupOption<T>[] {
  return state.groupBy.flatMap((id) => config.groups?.find((group) => group.id === id) ?? [])
}

/** The rows in a tree of groups, or an empty list when nothing is grouped. */
export function groupRows<T>(rows: readonly T[], config: SearchConfig<T>, state: QueryState): GroupNode<T>[] {
  return build(rows, activeGroups(config, state), '')
}

export type Direction = 'asc' | 'desc'

/** A new list ordered by a value. Equal values keep their order. */
export function sortRows<T>(rows: readonly T[], value: (row: T) => string | number, direction: Direction): T[] {
  const sign = direction === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    const [x, y] = [value(a), value(b)]
    return sign * (typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y)))
  })
}

export const addSearch = (state: QueryState, fieldId: string | null, text: string): QueryState =>
  text.trim() === ''
    ? state
    : { ...state, searches: [...state.searches, { fieldId, text: text.trim() }] }

/** Takes one text out of the search, to correct it. Only the first one that matches. */
export function withoutSearch(state: QueryState, fieldId: string | null, text: string): QueryState {
  const index = state.searches.findIndex((search) => search.fieldId === fieldId && search.text === text)
  return index < 0 ? state : { ...state, searches: state.searches.filter((_, position) => position !== index) }
}

/** Takes out the criterion that was added last (a text, or else a filter), to see what it was hiding. */
export function withoutLast(state: QueryState): QueryState {
  if (state.searches.length > 0) return { ...state, searches: state.searches.slice(0, -1) }
  if (state.filters.length > 0) return { ...state, filters: state.filters.slice(0, -1) }
  return state
}

const toggled = (list: readonly string[], id: string) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id])

export const toggleFilter = (state: QueryState, id: string): QueryState => ({ ...state, filters: toggled(state.filters, id) })

export const toggleGroup = (state: QueryState, id: string): QueryState => ({ ...state, groupBy: toggled(state.groupBy, id) })

/** One chip of the search bar. */
export interface Facet {
  id: string
  kind: 'search' | 'filter' | 'group'
  title: string
  /** Shown joined with "o", as in Odoo. */
  values: string[]
  /** Only in the chips of a text: the field where it looks, null for all of them. */
  fieldId?: string | null
  /** The state without this chip. */
  without: (state: QueryState) => QueryState
}

/** The chips that describe a state, in the order the person chose them. */
export function facetsOf<T>(config: SearchConfig<T>, state: QueryState): Facet[] {
  const facets: Facet[] = []
  const seen = new Set<string | null>()
  for (const { fieldId } of state.searches) {
    if (seen.has(fieldId)) continue
    seen.add(fieldId)
    const field = config.fields.find((item) => item.id === fieldId)
    facets.push({
      id: `search:${fieldId ?? ''}`,
      kind: 'search',
      fieldId,
      title: field?.label ?? 'Todo',
      values: state.searches.filter((search) => search.fieldId === fieldId).map((search) => search.text),
      without: (current) => ({ ...current, searches: current.searches.filter((search) => search.fieldId !== fieldId) }),
    })
  }
  const groups = new Map<string, FilterOption<T>[]>()
  for (const id of state.filters) {
    const option = config.filters?.find((item) => item.id === id)
    if (option) groups.set(option.group, [...(groups.get(option.group) ?? []), option])
  }
  for (const [group, options] of groups) {
    facets.push({
      id: `filter:${group}`,
      kind: 'filter',
      title: group,
      values: options.map((option) => option.label),
      without: (current) => ({
        ...current,
        filters: current.filters.filter((id) => !options.some((option) => option.id === id)),
      }),
    })
  }
  const grouped = activeGroups(config, state)
  if (grouped.length > 0) {
    facets.push({
      id: 'group',
      kind: 'group',
      title: 'Agrupado por',
      values: grouped.map((group) => group.label),
      without: (current) => ({ ...current, groupBy: [] }),
    })
  }
  return facets
}
