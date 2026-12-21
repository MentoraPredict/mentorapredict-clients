import { describe, expect, it } from 'vitest'
import {
  addSearch,
  emptyQuery,
  facetsOf,
  filterRows,
  groupRows,
  isEmptyQuery,
  normalize,
  sortRows,
  toggleFilter,
  toggleGroup,
  withoutLast,
  withoutSearch,
  type QueryState,
  type SearchConfig,
} from './tableQuery'

interface Person {
  name: string
  email: string
  roles: string[]
  active: boolean
  age: number
}

const PEOPLE: Person[] = [
  { name: 'María López', email: 'maria@escuela.ec', roles: ['DOC', 'ADM'], active: true, age: 41 },
  { name: 'José Pérez', email: 'jose@escuela.ec', roles: ['DOC'], active: false, age: 35 },
  { name: 'Ana Mora', email: 'ana@correo.com', roles: ['EST'], active: true, age: 9 },
  { name: 'Luis Ríos', email: 'luis@correo.com', roles: [], active: true, age: 28 },
]

const CONFIG: SearchConfig<Person> = {
  fields: [
    { id: 'name', label: 'Nombre', text: (person) => person.name },
    { id: 'email', label: 'Correo', text: (person) => person.email },
  ],
  filters: [
    { id: 'active', label: 'Activos', group: 'Estado', test: (person) => person.active },
    { id: 'inactive', label: 'Inactivos', group: 'Estado', test: (person) => !person.active },
    { id: 'school', label: 'De la escuela', group: 'Correo', test: (person) => person.email.endsWith('escuela.ec') },
  ],
  groups: [
    { id: 'role', label: 'Rol', keys: (person) => person.roles, valueLabel: (key) => `Rol ${key}` },
    { id: 'state', label: 'Estado', keys: (person) => [person.active ? 'yes' : 'no'] },
  ],
}

const names = (rows: Person[]) => rows.map((person) => person.name)
const state = (patch: Partial<QueryState>): QueryState => ({ ...emptyQuery, ...patch })

describe('text search', () => {
  it('ignores accents and capital letters', () => {
    expect(normalize('  María ')).toBe('maria')
    const found = filterRows(PEOPLE, CONFIG, addSearch(emptyQuery, null, 'MARIA'))
    expect(names(found)).toEqual(['María López'])
  })

  it('looks in every field when there is none, and only in one when there is', () => {
    expect(names(filterRows(PEOPLE, CONFIG, addSearch(emptyQuery, null, 'correo.com')))).toEqual(['Ana Mora', 'Luis Ríos'])
    expect(filterRows(PEOPLE, CONFIG, addSearch(emptyQuery, 'name', 'correo.com'))).toEqual([])
  })

  it('takes two texts of the same field as alternatives and two fields as requirements', () => {
    const same = addSearch(addSearch(emptyQuery, 'name', 'ana'), 'name', 'luis')
    expect(names(filterRows(PEOPLE, CONFIG, same))).toEqual(['Ana Mora', 'Luis Ríos'])
    const different = addSearch(addSearch(emptyQuery, 'name', 'a'), 'email', 'escuela')
    expect(names(filterRows(PEOPLE, CONFIG, different))).toEqual(['María López'])
  })

  it('does not add an empty text and does not filter with one', () => {
    expect(addSearch(emptyQuery, null, '   ')).toBe(emptyQuery)
    const blank = state({ searches: [{ fieldId: null, text: ' ' }] })
    expect(filterRows(PEOPLE, CONFIG, blank)).toHaveLength(4)
  })
})

describe('filters', () => {
  it('takes the options of a group as alternatives', () => {
    const both = state({ filters: ['active', 'inactive'] })
    expect(filterRows(PEOPLE, CONFIG, both)).toHaveLength(4)
  })

  it('asks for every group at once', () => {
    const query = state({ filters: ['active', 'school'] })
    expect(names(filterRows(PEOPLE, CONFIG, query))).toEqual(['María López'])
  })

  it('turns an option on and off', () => {
    const on = toggleFilter(emptyQuery, 'active')
    expect(on.filters).toEqual(['active'])
    expect(toggleFilter(on, 'active').filters).toEqual([])
  })
})

describe('groups', () => {
  it('puts a row with several values in each group and one without values in "Sin valor"', () => {
    const tree = groupRows(PEOPLE, CONFIG, state({ groupBy: ['role'] }))
    expect(tree.map((node) => [node.label, node.count])).toEqual([
      ['Rol ADM', 1],
      ['Rol DOC', 2],
      ['Rol EST', 1],
      ['Sin valor', 1],
    ])
    expect(names(tree[1]!.rows)).toEqual(['María López', 'José Pérez'])
  })

  it('nests the groups in the order chosen, and only the last level has rows', () => {
    const tree = groupRows(PEOPLE, CONFIG, state({ groupBy: ['state', 'role'] }))
    const active = tree.find((node) => node.label === 'yes')!
    expect(active.field).toBe('Estado')
    expect(active.count).toBe(3)
    expect(active.rows).toEqual([])
    expect(active.children.map((child) => `${child.label}:${child.count}`)).toEqual(['Rol ADM:1', 'Rol DOC:1', 'Rol EST:1', 'Sin valor:1'])
    const ids = tree.flatMap((node) => [node.id, ...node.children.map((child) => child.id)])
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('gives nothing when nothing is grouped or the group is unknown', () => {
    expect(groupRows(PEOPLE, CONFIG, emptyQuery)).toEqual([])
    expect(groupRows(PEOPLE, CONFIG, state({ groupBy: ['nothing'] }))).toEqual([])
    expect(toggleGroup(toggleGroup(emptyQuery, 'role'), 'role').groupBy).toEqual([])
  })
})

describe('order', () => {
  it('orders by text and by number, up and down, without changing the original', () => {
    expect(names(sortRows(PEOPLE, (person) => person.name, 'asc'))).toEqual(['Ana Mora', 'José Pérez', 'Luis Ríos', 'María López'])
    expect(names(sortRows(PEOPLE, (person) => person.age, 'desc'))).toEqual(['María López', 'José Pérez', 'Luis Ríos', 'Ana Mora'])
    expect(sortRows(PEOPLE, (person) => String(person.age), 'asc').map((person) => person.age)).toEqual([9, 28, 35, 41])
    expect(PEOPLE[0]!.name).toBe('María López')
  })
})

describe('chips of the search bar', () => {
  const query = state({
    searches: [
      { fieldId: 'name', text: 'ana' },
      { fieldId: null, text: 'escuela' },
      { fieldId: 'name', text: 'luis' },
    ],
    filters: ['active', 'inactive', 'school'],
    groupBy: ['role', 'state', 'nothing'],
  })

  it('describes the state, with a chip for each field and each group of filters', () => {
    expect(facetsOf(CONFIG, query).map((facet) => [facet.kind, facet.title, facet.values])).toEqual([
      ['search', 'Nombre', ['ana', 'luis']],
      ['search', 'Todo', ['escuela']],
      ['filter', 'Estado', ['Activos', 'Inactivos']],
      ['filter', 'Correo', ['De la escuela']],
      ['group', 'Agrupado por', ['Rol', 'Estado']],
    ])
  })

  it('removes only what a chip says', () => {
    const [name, all, state2, , group] = facetsOf(CONFIG, query)
    expect(name!.without(query).searches).toEqual([{ fieldId: null, text: 'escuela' }])
    expect(all!.without(query).searches.map((search) => search.text)).toEqual(['ana', 'luis'])
    expect(state2!.without(query).filters).toEqual(['school'])
    expect(group!.without(query).groupBy).toEqual([])
  })

  it('says in which field a text chip looks, so that a text can be corrected there', () => {
    const [name, all] = facetsOf(CONFIG, query)
    expect(name!.fieldId).toBe('name')
    expect(all!.fieldId).toBeNull()
    expect(facetsOf(CONFIG, query)[2]!.fieldId).toBeUndefined()
  })

  it('takes one text out of the search, the first that matches, and nothing else', () => {
    expect(withoutSearch(query, 'name', 'luis').searches.map((search) => search.text)).toEqual(['ana', 'escuela'])
    const twice = state({ searches: [{ fieldId: null, text: 'a' }, { fieldId: null, text: 'a' }] })
    expect(withoutSearch(twice, null, 'a').searches).toHaveLength(1)
    expect(withoutSearch(query, 'email', 'ana')).toBe(query)
    expect(withoutSearch(query, 'name', 'nadie')).toBe(query)
  })

  it('takes out the last text, then the last filter, and leaves the groupings', () => {
    const full = state({ searches: [{ fieldId: null, text: 'a' }, { fieldId: null, text: 'b' }], filters: ['f1', 'f2'], groupBy: ['g'] })
    const noB = withoutLast(full)
    expect(noB.searches.map((search) => search.text)).toEqual(['a'])
    const noA = withoutLast(noB)
    expect(noA.searches).toEqual([])
    expect(noA.filters).toEqual(['f1', 'f2'])
    expect(withoutLast(noA).filters).toEqual(['f1'])
    expect(withoutLast(withoutLast(withoutLast(noA))).groupBy).toEqual(['g'])
    expect(withoutLast(emptyQuery)).toBe(emptyQuery)
  })

  it('has no chips for an empty state, and an unknown filter has none', () => {
    expect(isEmptyQuery(emptyQuery)).toBe(true)
    expect(isEmptyQuery(query)).toBe(false)
    expect(facetsOf(CONFIG, state({ filters: ['nothing'] }))).toEqual([])
  })
})
