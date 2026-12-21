import type { Edit } from './viewEdit'
import { STYLE_TOKENS, unknownStyles } from './viewStyles'
import type { ListColumn, View, ViewExtension, ViewNode, ViewOp } from './views'
import { XmlError, parseXml, toXml, type XmlElement } from './xml'

/**
 * The changes of a view as XML, the way the `arch` of an inherited view is written in Odoo. A person edits this
 * text; the application reads it back into the same `ViewOp`s that the structure editor makes. For example:
 *
 *     <view id="identity.user.form">
 *       <change name="Resaltar el correo" active="true">
 *         <modify target="email" class="bold danger"/>
 *       </change>
 *       <change name="Un campo más">
 *         <append target="left">
 *           <field id="custom-surname" name="surname"/>
 *         </append>
 *       </change>
 *     </view>
 */

type Item = ViewNode | ListColumn
type ItemTag = 'field' | 'widget' | 'tab' | 'column'

/** What a person may write in an element, which is also what is written back. */
const ITEM_ATTRIBUTES: Readonly<Record<ItemTag, readonly string[]>> = {
  field: ['id', 'name', 'label', 'widget', 'readonly', 'invisible', 'empty', 'class'],
  widget: ['id', 'widget', 'invisible', 'class'],
  tab: ['id', 'label', 'invisible', 'class'],
  column: ['id', 'field', 'label', 'widget', 'sortable', 'invisible', 'class'],
}

const REQUIRED: Readonly<Record<ItemTag, readonly string[]>> = {
  field: ['id', 'name'],
  widget: ['id', 'widget'],
  tab: ['id', 'label'],
  column: ['id', 'field'],
}

const BOOLEANS: readonly string[] = ['invisible', 'readonly', 'sortable']
/** What `modify` may change. The `id` and the kind of an element do not change: other changes point at them. */
const MODIFIABLE: readonly string[] = ['label', 'widget', 'empty', 'invisible', 'readonly', 'sortable', 'class', 'name', 'field']
const INSERTS = ['before', 'after', 'replace', 'append', 'prepend'] as const
const OPS: readonly string[] = [...INSERTS, 'remove', 'modify']
const TAGS_OF: Readonly<Record<View['type'], readonly ItemTag[]>> = { form: ['field', 'widget', 'tab'], list: ['column'] }

const element = (tag: string, attrs: Record<string, string> = {}, children: XmlElement[] = []): XmlElement => ({ tag, attrs, children, text: '', line: 0 })

const propElement = (name: string, value: unknown): XmlElement => {
  if (typeof value === 'string') return element('prop', { name, value })
  const type = typeof value === 'number' ? 'number' : typeof value === 'boolean' ? 'boolean' : 'json'
  return element('prop', { name, value: type === 'json' ? JSON.stringify(value) : String(value), type })
}

function itemElement(item: Item): XmlElement {
  const tag: ItemTag = 'field' in item ? 'column' : item.type
  const values = item as unknown as Record<string, unknown>
  const attrs = Object.fromEntries(ITEM_ATTRIBUTES[tag].flatMap((name): [string, string][] => (values[name] === undefined ? [] : [[name, String(values[name])]])))
  const children: XmlElement[] = []
  if ('type' in item && item.type === 'tab') children.push(...item.children.map(itemElement))
  if ('type' in item && item.type === 'widget' && item.props) children.push(...Object.entries(item.props).map(([name, value]) => propElement(name, value)))
  return element(tag, attrs, children)
}

function opElement(op: ViewOp): XmlElement {
  if (op.op === 'remove') return element('remove', { target: op.target })
  if (op.op === 'modify') {
    const attrs = Object.entries(op.attrs).map(([name, value]): [string, string] => [name, typeof value === 'string' ? value : JSON.stringify(value)])
    return element('modify', { target: op.target, ...Object.fromEntries(attrs) })
  }
  return element(op.op, { target: op.target }, op.items.map(itemElement))
}

/** The changes of one view as the text that the code tab shows. */
export function changesToXml(viewId: string, changes: readonly Pick<ViewExtension, 'name' | 'active' | 'ops'>[]): string {
  const list = changes.map((change) => element('change', { name: change.name ?? '', active: String(change.active !== false) }, change.ops.map(opElement)))
  return toXml(element('view', { id: viewId }, list))
}

export type Parsed = { ok: true; changes: Edit[] } | { ok: false; errors: string[] }

/** Collects the mistakes of a text, each with the line of the element that has it. */
class Report {
  readonly errors: string[] = []
  add(where: XmlElement, message: string) {
    this.errors.push(`Línea ${where.line}: ${message}`)
  }
  /** The attributes that an element may not have. */
  only(where: XmlElement, allowed: readonly string[]) {
    for (const name of Object.keys(where.attrs)) {
      if (!allowed.includes(name)) this.add(where, `«${name}» no es un atributo de «<${where.tag}>». Acepta: ${allowed.join(', ')}.`)
    }
  }
  /** An attribute that is `true` or `false`. */
  flag(where: XmlElement, name: string): boolean | undefined {
    const value = where.attrs[name]
    if (value === undefined) return undefined
    if (value === 'true' || value === 'false') return value === 'true'
    this.add(where, `«${name}» debe ser true o false, no «${value}».`)
    return undefined
  }
  style(where: XmlElement) {
    const unknown = unknownStyles(where.attrs.class)
    if (unknown.length > 0) this.add(where, `«${unknown.join(', ')}» no ${unknown.length === 1 ? 'es un estilo' : 'son estilos'}. Los estilos son: ${STYLE_TOKENS.join(', ')}.`)
  }
}

type ValueReader = (prop: XmlElement, value: string, report: Report) => unknown

const VALUE_READERS = new Map<string, ValueReader>([
  [
    'number',
    (prop, value, report) => {
      const number = Number(value)
      if (value.trim() === '' || Number.isNaN(number)) report.add(prop, `«${value}» no es un número.`)
      return number
    },
  ],
  [
    'boolean',
    (prop, value, report) => {
      if (value !== 'true' && value !== 'false') report.add(prop, `«${value}» debe ser true o false.`)
      return value === 'true'
    },
  ],
  [
    'json',
    (prop, value, report) => {
      try {
        return JSON.parse(value) as unknown
      } catch {
        report.add(prop, `«${value}» no es JSON válido.`)
        return null
      }
    },
  ],
])

function propValue(prop: XmlElement, report: Report): unknown {
  const { value = '', type = 'string' } = prop.attrs
  const read = VALUE_READERS.get(type)
  if (read) return read(prop, value, report)
  if (type !== 'string') report.add(prop, `«type» debe ser string, number, boolean o json, no «${type}».`)
  return value
}

/** The attributes of one element of a view. */
function checkItem(node: XmlElement, tag: ItemTag, report: Report) {
  report.only(node, ITEM_ATTRIBUTES[tag])
  for (const name of REQUIRED[tag]) if (!node.attrs[name]) report.add(node, `«<${tag}>» necesita el atributo «${name}».`)
  for (const name of BOOLEANS) report.flag(node, name)
  report.style(node)
}

/** What goes inside: only a tab holds elements, and a widget its properties. */
function readChildren(node: XmlElement, tag: ItemTag, view: View, report: Report): Item[] {
  const children: Item[] = []
  for (const child of node.children) {
    if (tag === 'tab') {
      const read = readItem(child, view, report)
      if (read) children.push(read)
    } else if (tag === 'widget' && child.tag === 'prop') {
      report.only(child, ['name', 'value', 'type'])
      if (!child.attrs.name) report.add(child, '«<prop>» necesita el atributo «name».')
    } else {
      report.add(child, `«<${tag}>» no puede tener «<${child.tag}>» dentro.`)
    }
  }
  return children
}

function widgetProps(node: XmlElement, report: Report): Record<string, unknown> {
  const named = node.children.filter((child) => child.tag === 'prop' && child.attrs.name)
  return Object.fromEntries(named.map((child) => [child.attrs.name as string, propValue(child, report)]))
}

function toItem(tag: ItemTag, values: object, children: Item[], props: object): Item {
  if (tag === 'tab') return { ...values, type: 'tab', children: children as ViewNode[] } as unknown as ViewNode
  if (tag === 'widget') return { ...values, type: 'widget', ...(Object.keys(props).length > 0 ? { props } : {}) } as unknown as ViewNode
  if (tag === 'field') return { ...values, type: 'field' } as unknown as ViewNode
  return values as unknown as ListColumn
}

function readItem(node: XmlElement, view: View, report: Report): Item | undefined {
  const allowed = TAGS_OF[view.type]
  const tag = allowed.find((candidate) => candidate === node.tag)
  if (!tag) {
    report.add(node, `«<${node.tag}>» no puede ir en ${view.type === 'form' ? 'un formulario' : 'una lista'}. Aquí se usa: ${allowed.map((name) => `«<${name}>»`).join(', ')}.`)
    return undefined
  }
  const before = report.errors.length
  checkItem(node, tag, report)
  const values = Object.fromEntries(
    Object.entries(node.attrs).map(([name, value]) => [name, BOOLEANS.includes(name) ? value === 'true' : value]),
  )
  const children = readChildren(node, tag, view, report)
  const props = tag === 'widget' ? widgetProps(node, report) : {}
  return report.errors.length > before ? undefined : toItem(tag, values, children, props)
}

/** What each operation takes: its attributes and whether it holds elements. */
function checkOp(node: XmlElement, report: Report) {
  if (node.tag === 'remove') {
    report.only(node, ['target'])
    if (node.children.length > 0) report.add(node, '«<remove>» no lleva nada dentro.')
  } else if (node.tag === 'modify') {
    report.only(node, ['target', ...MODIFIABLE])
    if (Object.keys(node.attrs).length < 2) report.add(node, '«<modify>» necesita al menos un atributo que cambiar, además de «target».')
    for (const name of BOOLEANS) report.flag(node, name)
    report.style(node)
    if (node.children.length > 0) report.add(node, '«<modify>» no lleva nada dentro: los cambios van como atributos.')
  } else {
    report.only(node, ['target'])
    if (node.children.length === 0) report.add(node, `«<${node.tag}>» necesita al menos un elemento dentro.`)
  }
}

function modifyOp(node: XmlElement, target: string): ViewOp {
  const attrs = Object.fromEntries(
    Object.entries(node.attrs)
      .filter(([name]) => name !== 'target')
      .map(([name, value]) => [name, BOOLEANS.includes(name) ? value === 'true' : value]),
  )
  return { op: 'modify', target, attrs }
}

function readOp(node: XmlElement, view: View, report: Report): ViewOp | undefined {
  if (!OPS.includes(node.tag)) {
    report.add(node, `«<${node.tag}>» no es una operación. Use: ${OPS.map((name) => `«<${name}>»`).join(', ')}.`)
    return undefined
  }
  const before = report.errors.length
  const target = node.attrs.target
  if (!target) report.add(node, `«<${node.tag}>» necesita «target»: el id de un elemento, de un área o de una pestaña.`)

  checkOp(node, report)
  if (!target || report.errors.length > before) return undefined

  if (node.tag === 'remove') return { op: 'remove', target }
  if (node.tag === 'modify') return modifyOp(node, target)
  const items = node.children.flatMap((child) => {
    const item = readItem(child, view, report)
    return item ? [item] : []
  })
  if (report.errors.length > before) return undefined
  return { op: node.tag as (typeof INSERTS)[number], target, items }
}

/**
 * Reads the text of the code tab. It says every mistake it finds, each with its line, and gives no changes
 * when there is one, so that a half-written text never reaches the screens.
 */
export function parseChangesXml(source: string, view: View): Parsed {
  let root: XmlElement
  try {
    root = parseXml(source)
  } catch (error) {
    if (error instanceof XmlError) return { ok: false, errors: [error.message] }
    throw error
  }
  const report = new Report()
  if (root.tag !== 'view') return { ok: false, errors: [`Línea ${root.line}: la etiqueta principal debe ser «<view>», no «<${root.tag}>».`] }
  report.only(root, ['id'])
  if (root.attrs.id !== undefined && root.attrs.id !== view.id) report.add(root, `este texto es de la vista «${root.attrs.id}», no de «${view.id}».`)

  const changes: Edit[] = []
  root.children.forEach((node, index) => {
    if (node.tag !== 'change') {
      report.add(node, `dentro de «<view>» solo puede haber «<change>», no «<${node.tag}>».`)
      return
    }
    report.only(node, ['name', 'active'])
    const active = report.flag(node, 'active')
    const ops = node.children.flatMap((child) => {
      const op = readOp(child, view, report)
      return op ? [op] : []
    })
    changes.push({ view: view.id, name: node.attrs.name?.trim() || `Cambio ${index + 1}`, ops, active: active !== false })
  })
  return report.errors.length > 0 ? { ok: false, errors: report.errors } : { ok: true, changes }
}

/** How many changes a text of changes has, or 0 when it cannot be read: for the list of versions. */
export function countChanges(source: string): number {
  try {
    return parseXml(source).children.filter((node) => node.tag === 'change').length
  } catch {
    return 0
  }
}
