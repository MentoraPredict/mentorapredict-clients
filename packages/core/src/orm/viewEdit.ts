import { FORM_AREAS, type ListColumn, type View, type ViewNode, type ViewOp } from './views'

/**
 * Editing a view from the application, the way Odoo does it: the base view is never touched. Every edit is
 * a new change (an "inherited view" in Odoo) that the registry applies on top of it, so it can be turned off,
 * deleted, or the whole view reset. This file builds those changes; `viewXml.ts` reads and writes the ones that a person edits as text.
 */

/** The module that the changes made from the application belong to. */
export const CUSTOM_MODULE = 'custom'
/** Higher than any module: what a person changes is applied last and has the last word. */
export const CUSTOM_PRIORITY = 1000

/** A change that has not been given an identifier yet. */
export interface Edit {
  view: string
  /** What it does, in words. */
  name: string
  ops: ViewOp[]
  /** `false` keeps it in the list without applying it. */
  active?: boolean
}

export type OutlineKind = 'field' | 'widget' | 'tab' | 'column'

/** One line of the outline of a view: an element, where it is and what can be done to it. */
export interface OutlineRow {
  id: string
  kind: OutlineKind
  /** `left`, `right`, `intro`, `tabs` or `columns`. */
  area: string
  /** The list that holds it: its area, the id of its tab or `columns`. Elements of one container move among themselves. */
  container: string
  depth: number
  label: string
  invisible: boolean
  /** Its styles, as the names of `class`. */
  style?: string
  /** The place among the elements of its container, and how many there are. */
  index: number
  count: number
}

type Item = ViewNode | ListColumn

function rowOf(item: Item, area: string, container: string, depth: number, index: number, count: number, labelOf: (name: string) => string): OutlineRow {
  const base = { id: item.id, area, container, depth, invisible: item.invisible === true, index, count, ...(item.class ? { style: item.class } : {}) }
  if ('field' in item) return { ...base, kind: 'column', label: item.label ?? labelOf(item.field) }
  if (item.type === 'field') return { ...base, kind: 'field', label: item.label ?? labelOf(item.name) }
  if (item.type === 'tab') return { ...base, kind: 'tab', label: item.label }
  return { ...base, kind: 'widget', label: `Pieza «${item.widget}»` }
}

/** The elements of a view in the order that they are drawn, tabs with their content under them. `labelOf` gives the label of a field. */
export function outline(view: View, labelOf: (name: string) => string): OutlineRow[] {
  if (view.type === 'list') {
    return view.columns.map((column, index) => rowOf(column, 'columns', 'columns', 0, index, view.columns.length, labelOf))
  }
  const rows: OutlineRow[] = []
  const walk = (items: readonly ViewNode[], area: string, container: string, depth: number) => {
    items.forEach((item, index) => {
      rows.push(rowOf(item, area, container, depth, index, items.length, labelOf))
      if (item.type === 'tab') walk(item.children, area, item.id, depth + 1)
    })
  }
  for (const area of FORM_AREAS) walk(view.areas[area], area, area, 0)
  return rows
}

/** An element of the view by its id, wherever it is. */
export function findItem(view: View, id: string): Item | undefined {
  if (view.type === 'list') return view.columns.find((column) => column.id === id)
  const walk = (items: readonly ViewNode[]): ViewNode | undefined => {
    for (const item of items) {
      if (item.id === id) return item
      const inside = item.type === 'tab' ? walk(item.children) : undefined
      if (inside) return inside
    }
    return undefined
  }
  for (const area of FORM_AREAS) {
    const found = walk(view.areas[area])
    if (found) return found
  }
  return undefined
}

export function hideEdit(view: string, row: OutlineRow, hidden: boolean): Edit {
  return {
    view,
    name: `${hidden ? 'Ocultar' : 'Mostrar'} «${row.label}»`,
    ops: [{ op: 'modify', target: row.id, attrs: { invisible: hidden } }],
  }
}

export function renameEdit(view: string, row: OutlineRow, label: string): Edit {
  return { view, name: `Renombrar «${row.label}» como «${label}»`, ops: [{ op: 'modify', target: row.id, attrs: { label } }] }
}

/** Gives an element some styles (the names of `class`), or takes them all away when there are none. */
export function styleEdit(view: string, row: OutlineRow, style: string | undefined): Edit {
  return {
    view,
    name: style ? `Dar estilo (${style}) a «${row.label}»` : `Quitar el estilo de «${row.label}»`,
    ops: [{ op: 'modify', target: row.id, attrs: { class: style ?? '' } }],
  }
}

export function removeEdit(view: string, row: OutlineRow): Edit {
  return { view, name: `Quitar «${row.label}»`, ops: [{ op: 'remove', target: row.id }] }
}

/**
 * Moves an element one place up (`-1`) or down (`1`) among the ones of its container, as "remove it and put
 * it again next to its neighbour". It gives nothing when it is already at the end.
 */
export function moveEdit(view: View, rows: readonly OutlineRow[], id: string, direction: -1 | 1): Edit | undefined {
  const row = rows.find((candidate) => candidate.id === id)
  const neighbour = row && rows.find((candidate) => candidate.container === row.container && candidate.index === row.index + direction)
  const item = findItem(view, id)
  if (!row || !neighbour || !item) return undefined
  return {
    view: view.id,
    name: `${direction < 0 ? 'Subir' : 'Bajar'} «${row.label}»`,
    ops: [
      { op: 'remove', target: id },
      { op: direction < 0 ? 'before' : 'after', target: neighbour.id, items: [item] },
    ],
  }
}

/** The id for a new element: free in the view, even if the same field is added twice. */
function freeId(view: View, base: string): string {
  let id = base
  for (let n = 2; findItem(view, id); n += 1) id = `${base}-${n}`
  return id
}

/** Adds a field of the model to an area, to a tab (its id) or, in a list, as a column. */
export function addFieldEdit(view: View, container: string, name: string, label: string): Edit {
  const id = freeId(view, `custom-${name}`)
  const item: Item = view.type === 'list' ? { id, field: name, sortable: true } : { id, type: 'field', name }
  return { view: view.id, name: `Agregar «${label}»`, ops: [{ op: 'append', target: view.type === 'list' ? 'columns' : container, items: [item] }] }
}

/** The fields of the model that the view does not show yet, with their labels. */
export function missingFields(view: View, fields: Readonly<Record<string, { label: string }>>): { name: string; label: string }[] {
  const shown = new Set(
    outline(view, (name) => name).flatMap((row) => (row.kind === 'field' || row.kind === 'column' ? [fieldOf(view, row.id)] : [])),
  )
  return Object.entries(fields)
    .filter(([name]) => !shown.has(name))
    .map(([name, field]) => ({ name, label: field.label }))
}

function fieldOf(view: View, id: string): string | undefined {
  const item = findItem(view, id)
  if (!item) return undefined
  return 'field' in item ? item.field : item.type === 'field' ? item.name : undefined
}

/** The names of the widgets (pieces of a sheet that a module draws) that a form uses, once each. */
export function widgetNames(view: View): string[] {
  if (view.type === 'list') return []
  const names = new Set<string>()
  const walk = (items: readonly ViewNode[]) => {
    for (const item of items) {
      if (item.type === 'widget') names.add(item.widget)
      if (item.type === 'tab') walk(item.children)
    }
  }
  for (const area of FORM_AREAS) walk(view.areas[area])
  return [...names]
}

/** An invented record of a model, to show a view before it has real data. `n` makes the records differ. */
export function sampleRecord(
  fields: Readonly<Record<string, { type: string; label: string; options?: Readonly<Record<string, string>> | undefined }>>,
  n = 1,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).map(([name, field]) => {
      if (field.type === 'boolean') return [name, n % 2 === 1]
      const first = field.options && Object.keys(field.options)[0]
      if (first) return [name, first]
      return [name, `${field.label} de ejemplo ${n}`]
    }),
  )
}
