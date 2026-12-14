/**
 * The views of the application, as data and not as code, the way Odoo keeps them: a form says which fields
 * go where, a list says which columns it has. Because a view is plain JSON, a module can change it without
 * touching the screen (`ViewExtension`, like the `xpath` of Odoo), and one day the server may send it.
 */

/** A field of the model, shown as a labelled row. */
export interface FieldNode {
  id: string
  type: 'field'
  /** The name of the field in the model. */
  name: string
  /** Replaces the label of the model. */
  label?: string
  /** How it is shown: `mono`, `badge`… or a widget that a module registers. By default, by the type of the field. */
  widget?: string
  readonly?: boolean
  invisible?: boolean
  /** What to show when the value is empty. */
  empty?: string
  /** Styles by name (`bold danger`), from the short list of `viewStyles.ts`. */
  class?: string
}

/** A piece of the screen that is not a field, such as the table of roles of a user. A module registers its code. */
export interface WidgetNode {
  id: string
  type: 'widget'
  widget: string
  props?: Readonly<Record<string, unknown>>
  invisible?: boolean
  /** Styles by name (`bold danger`), from the short list of `viewStyles.ts`. */
  class?: string
}

/** A tab of the sheet. */
export interface TabNode {
  id: string
  type: 'tab'
  label: string
  children: ViewNode[]
  invisible?: boolean
  /** Styles by name (`bold danger`), from the short list of `viewStyles.ts`. */
  class?: string
}

export type ViewNode = FieldNode | WidgetNode | TabNode

/** The parts of a sheet, as the base template of the application has them. */
export const FORM_AREAS = ['intro', 'left', 'right', 'tabs'] as const
export type FormArea = (typeof FORM_AREAS)[number]

export interface FormView {
  /** `<service>.<model>.form`, such as `identity.user.form`. */
  id: string
  type: 'form'
  model: string
  title: string
  /** What the screen is for. It goes behind the "?". */
  lead: string
  areas: Record<FormArea, ViewNode[]>
}

export interface ListColumn {
  id: string
  field: string
  label?: string
  widget?: string
  sortable?: boolean
  invisible?: boolean
  /** Styles by name (`bold danger`), from the short list of `viewStyles.ts`. */
  class?: string
}

export interface ListView {
  id: string
  type: 'list'
  model: string
  title: string
  lead: string
  columns: ListColumn[]
  /** The fields that the search bar looks into. */
  searchFields: string[]
  groupBy: string[]
  /** Makes the whole row a link. `{id}` is the identifier of the record. */
  rowLink?: string
}

export type View = FormView | ListView

type Item = ViewNode | ListColumn

/** What a module may do to a view. Every node has an `id` to point at, as `xpath` points at an element. */
export type ViewOp =
  | { op: 'before' | 'after' | 'replace'; target: string; items: Item[] }
  | { op: 'remove'; target: string }
  /** Changes some properties of a node or a column: `{ label: 'Apellidos' }`, `{ invisible: true }`. */
  | { op: 'modify'; target: string; attrs: Readonly<Record<string, unknown>> }
  /** Adds to the end or the beginning of an area (`left`, `tabs`…), of a tab (its id) or of the columns (`columns`). */
  | { op: 'append' | 'prepend'; target: string; items: Item[] }

export interface ViewExtension {
  /** Names this change, so that it can be turned off or deleted later. A module that never takes one back needs none. */
  id?: string
  /** What the change does, in words, for the list of changes of a view. */
  name?: string
  /** `false` keeps the change but does not apply it, as the "active" box of an inherited view of Odoo. */
  active?: boolean
  /** The view that it changes. */
  view: string
  /** Who changes it, to tell where a change comes from and to be able to remove all of them. */
  module: string
  /** Lower numbers go first. The base view is always first. */
  priority?: number
  ops: ViewOp[]
}

export interface SkippedOp {
  module: string
  op: ViewOp
  reason: string
}

/** The lists of items of a view, each with the name that `append` and `prepend` use. */
function listsOf(view: View): { name: string; items: Item[] }[] {
  if (view.type === 'list') return [{ name: 'columns', items: view.columns }]
  const lists: { name: string; items: Item[] }[] = []
  const walk = (name: string, items: ViewNode[]) => {
    lists.push({ name, items })
    for (const item of items) if (item.type === 'tab') walk(item.id, item.children)
  }
  for (const area of FORM_AREAS) walk(area, view.areas[area])
  return lists
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

type InsertOp = Extract<ViewOp, { op: 'append' | 'prepend' }>
type PlacedOp = Exclude<ViewOp, InsertOp>

const isInsert = (op: ViewOp): op is InsertOp => op.op === 'append' || op.op === 'prepend'

function addToList(lists: ReturnType<typeof listsOf>, op: InsertOp, skip: (reason: string) => void) {
  const list = lists.find((candidate) => candidate.name === op.target)
  if (!list) skip(`there is no area, tab or list called "${op.target}"`)
  else if (op.op === 'append') list.items.push(...clone(op.items))
  else list.items.unshift(...clone(op.items))
}

/** A change next to, or on, the element with the id it points at. */
function changeItem(lists: ReturnType<typeof listsOf>, op: PlacedOp, skip: (reason: string) => void) {
  const found = lists.flatMap(({ items }) => {
    const index = items.findIndex((item) => item.id === op.target)
    return index < 0 ? [] : [{ items, index }]
  })[0]
  if (!found) {
    skip(`there is nothing with the id "${op.target}"`)
    return
  }
  const { items, index } = found
  const current = items[index]
  if (!current) return
  if (op.op === 'before') items.splice(index, 0, ...clone(op.items))
  else if (op.op === 'after') items.splice(index + 1, 0, ...clone(op.items))
  else if (op.op === 'replace') items.splice(index, 1, ...clone(op.items))
  else if (op.op === 'remove') items.splice(index, 1)
  else if (op.op === 'modify') {
    // The identifier and the kind of a node do not change: other changes point at them.
    const attrs = Object.entries(op.attrs).filter(([name]) => name !== 'id' && name !== 'type')
    items[index] = { ...current, ...Object.fromEntries(attrs) } as Item
  }
}

/**
 * Applies the changes in order on a copy of the view. A change that points at something that is not there is
 * not applied and is reported, so that a wrong extension never breaks the screen.
 */
export function extendView<V extends View>(base: V, extensions: readonly Pick<ViewExtension, 'module' | 'ops'>[]): { view: V; skipped: SkippedOp[] } {
  const view = clone(base)
  const skipped: SkippedOp[] = []

  for (const { module, ops } of extensions) {
    for (const op of ops) {
      const lists = listsOf(view)
      const skip = (reason: string) => skipped.push({ module, op, reason })
      if (isInsert(op)) addToList(lists, op, skip)
      else changeItem(lists, op, skip)
    }
  }
  return { view, skipped }
}
