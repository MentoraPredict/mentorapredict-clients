import type { GroupNode } from '@mentorapredict/core/query/tableQuery'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Column } from './types'
import type { Selection } from './useSelection'

export interface RowSettings<T> {
  columns: readonly Column<T>[]
  rowKey: (row: T) => string
  rowLabel?: ((row: T) => string) | undefined
  rowHref?: ((row: T) => string) | undefined
  selectable: boolean
  selection: Selection<T>
  /** The vertical room of each cell. */
  padding: string
}

const LINK_CLASS =
  'block after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand focus-visible:after:ring-inset'

function TableRow<T>({ item, settings }: { item: T; settings: RowSettings<T> }) {
  const { columns, rowKey, rowLabel, selectable, selection, padding } = settings
  const href = settings.rowHref?.(item)
  const selected = selection.has(item)
  return (
    <tr className={`relative border-t border-line ${selected ? 'bg-brand-soft' : 'hover:bg-canvas'}`}>
      {selectable && (
        <td className={`relative z-10 w-12 px-4 ${padding} align-top`}>
          <input
            type="checkbox"
            className="size-5 accent-brand"
            aria-label={`Seleccionar ${rowLabel ? rowLabel(item) : rowKey(item)}`}
            checked={selected}
            onChange={() => selection.toggleRow(item)}
          />
        </td>
      )}
      {columns.map((column, index) => (
        <td key={column.id} className={`px-4 ${padding} align-top ${column.className ?? ''}`}>
          {href && index === 0 ? (
            <Link to={href} {...(rowLabel ? { 'aria-label': rowLabel(item) } : {})} className={LINK_CLASS}>
              {column.cell(item)}
            </Link>
          ) : (
            column.cell(item)
          )}
        </td>
      ))}
    </tr>
  )
}

/** The header of a group and, when it is open, what is inside it. */
function TableGroup<T>({ node, depth, settings }: { node: GroupNode<T>; depth: number; settings: RowSettings<T> }) {
  const { columns, rowKey, selectable, selection } = settings
  const expanded = selection.open.has(node.id)
  const Chevron = expanded ? ChevronDown : ChevronRight
  return (
    <>
      <tr className="border-t border-line bg-canvas">
        <th scope="rowgroup" colSpan={columns.length + (selectable ? 1 : 0)} className="p-0 text-left font-semibold">
          <button
            type="button"
            aria-expanded={expanded}
            className="flex min-h-11 w-full items-center gap-2 px-4 text-left"
            style={{ paddingLeft: `${1 + depth * 1.5}rem` }}
            onClick={() => selection.toggleGroup(node.id)}
          >
            <Chevron className="size-4" aria-hidden="true" />
            {node.field}: {node.label}
            <span className="font-normal text-ink-soft">({node.count})</span>
          </button>
        </th>
      </tr>
      {expanded && (
        <>
          {node.children.map((child) => (
            <TableGroup key={child.id} node={child} depth={depth + 1} settings={settings} />
          ))}
          {node.rows.map((item) => (
            <TableRow key={rowKey(item)} item={item} settings={settings} />
          ))}
        </>
      )}
    </>
  )
}

export function TableBody<T>({ tree, rows, settings }: { tree: GroupNode<T>[]; rows: readonly T[]; settings: RowSettings<T> }) {
  return (
    <tbody>
      {tree.length > 0
        ? tree.map((node) => <TableGroup key={node.id} node={node} depth={0} settings={settings} />)
        : rows.map((item) => <TableRow key={settings.rowKey(item)} item={item} settings={settings} />)}
    </tbody>
  )
}
