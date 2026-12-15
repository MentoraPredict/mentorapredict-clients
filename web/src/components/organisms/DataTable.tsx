import {
  emptyQuery,
  filterRows,
  groupRows,
  isEmptyQuery,
  withoutLast,
  sortRows,
  type Direction,
  type GroupNode,
  type QueryState,
  type SearchConfig,
} from '@mentorapredict/core/query/tableQuery'
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, ChevronsUpDown, Inbox, SearchX, X } from 'lucide-react'
import { useId, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Select } from '@/components/atoms/Select'
import { CompactTitle } from '@/components/molecules/CompactTitle'
import { EmptyState } from '@/components/molecules/EmptyState'
import { HelpHint } from '@/components/molecules/HelpHint'
import { SearchBar } from './SearchBar'

export interface Column<T> {
  id: string
  label: string
  cell: (row: T) => ReactNode
  /** The value to order by. Without it, the column cannot be ordered. */
  sort?: (row: T) => string | number
  className?: string
}

/** An action on the rows that the person selected. The screen decides what it does and asks first if it must. */
export interface BulkAction<T> {
  id: string
  label: string
  run: (rows: T[], tools: { clear: () => void }) => void
}

interface DataTableProps<T> {
  /** Names the table for people who use a screen reader. */
  caption: string
  columns: readonly Column<T>[]
  rows: readonly T[]
  rowKey: (row: T) => string
  /**
   * The title of the screen. With `searchHost` it is only for screen readers, because the visible one is
   * the last breadcrumb. Without it, it goes in the same strip as the search and the buttons.
   */
  title?: string
  /** What the screen is for. It goes behind a "?" next to the title. */
  help?: string
  /** With actions, every row has a box to select it. */
  bulkActions?: readonly BulkAction<T>[]
  /** How a row is called, for the box that selects it. */
  rowLabel?: (row: T) => string
  /** Without it, the table has no search bar. */
  search?: SearchConfig<T>
  searchPlaceholder?: string
  /** Buttons such as "Nuevo": under the breadcrumbs with `searchHost`, otherwise at the right of the search bar. */
  actions?: ReactNode
  /**
   * Where the search bar and the "?" go: the place in front of the breadcrumbs (`actionsHost` of the
   * workspace), so that every list has them in the same spot. `null` is a place that is not ready yet.
   * Without it, they go in a strip inside the table.
   */
  searchHost?: HTMLElement | null | undefined
  /** For a table inside a screen, such as the roles of a user: less room in each row and no counter when everything fits. */
  dense?: boolean
  /** What to say when there is nothing to list. */
  emptyText?: string
  /** What the list is for and what to do first, under the text. */
  emptyHelp?: string
  /** The first step when there is nothing to list, such as a button to create the first one. */
  emptyAction?: ReactNode
  /** Rows per page at the start, when the list is not grouped. The person can change it. */
  pageSize?: number
  /**
   * Makes the whole row a link to this address. The first cell holds the one link, stretched over the
   * row, so there is a single way in for the mouse and for the keyboard.
   */
  rowHref?: (row: T) => string
}

interface Order {
  column: string
  direction: Direction
}

const PAGE_SIZE = 15
const PAGE_SIZES = [10, 15, 25, 50, 100]
const NO_CONFIG: SearchConfig<never> = { fields: [] }

/**
 * A list with search, filters, groupings, ordering and pages, as the lists of Odoo. A screen only says
 * what its columns and its search are; the rest is shared. The groups start closed, as in Odoo.
 */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  title,
  help,
  bulkActions,
  rowLabel,
  search,
  searchPlaceholder,
  actions,
  searchHost,
  dense = false,
  emptyText = 'No hay nada que mostrar.',
  emptyHelp,
  emptyAction,
  pageSize: initialSize = PAGE_SIZE,
  rowHref,
}: DataTableProps<T>) {
  const config = (search ?? NO_CONFIG) as SearchConfig<T>
  const [query, setQuery] = useState<QueryState>(emptyQuery)
  const [order, setOrder] = useState<Order | null>(null)
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(initialSize)
  const sizeId = useId()
  const sizes = useMemo(() => [...new Set([...PAGE_SIZES, initialSize])].sort((a, b) => a - b), [initialSize])
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const selectable = !!bulkActions && bulkActions.length > 0

  const shown = useMemo(() => {
    const found = filterRows(rows, config, query)
    const column = columns.find((item) => item.id === order?.column)
    return column?.sort && order ? sortRows(found, column.sort, order.direction) : found
  }, [rows, config, query, columns, order])
  const tree = useMemo(() => groupRows(shown, config, query), [shown, config, query])
  const grouped = tree.length > 0

  const pages = Math.max(1, Math.ceil(shown.length / size))
  const current = Math.min(page, pages)
  const visible = grouped ? shown : shown.slice((current - 1) * size, current * size)

  // The rows that can be seen now: the page, or the rows of the groups that are open.
  const rendered = useMemo(() => {
    const collect = (nodes: GroupNode<T>[]): T[] =>
      nodes.flatMap((node) => (open.has(node.id) ? [...collect(node.children), ...node.rows] : []))
    return grouped ? collect(tree) : visible
  }, [grouped, tree, visible, open])
  const chosen = shown.filter((item) => selected.has(rowKey(item)))
  const allRendered = rendered.length > 0 && rendered.every((item) => selected.has(rowKey(item)))
  const someRendered = rendered.some((item) => selected.has(rowKey(item)))
  const clear = () => setSelected(new Set())

  const toggleRendered = () =>
    setSelected((previous) => {
      const next = new Set(previous)
      for (const item of rendered) {
        if (allRendered) next.delete(rowKey(item))
        else next.add(rowKey(item))
      }
      return next
    })

  const toggleRow = (item: T) =>
    setSelected((previous) => {
      const next = new Set(previous)
      if (!next.delete(rowKey(item))) next.add(rowKey(item))
      return next
    })

  const change = (next: QueryState) => {
    setQuery(next)
    setPage(1)
    // A selection that the search then hides would act on rows that nobody sees.
    clear()
  }

  const sortBy = (column: Column<T>) => {
    setPage(1)
    setOrder((previous) => {
      if (previous?.column !== column.id) return { column: column.id, direction: 'asc' }
      return previous.direction === 'asc' ? { column: column.id, direction: 'desc' } : null
    })
  }

  const toggle = (id: string) =>
    setOpen((previous) => {
      const next = new Set(previous)
      if (!next.delete(id)) next.add(id)
      return next
    })

  const row = (item: T) => {
    const href = rowHref?.(item)
    return (
      <tr key={rowKey(item)} className={`relative border-t border-line ${selected.has(rowKey(item)) ? 'bg-brand-soft' : 'hover:bg-canvas'}`}>
        {selectable && (
          <td className={`relative z-10 w-12 px-4 ${padding} align-top`}>
            <input
              type="checkbox"
              className="size-5 accent-brand"
              aria-label={`Seleccionar ${rowLabel ? rowLabel(item) : rowKey(item)}`}
              checked={selected.has(rowKey(item))}
              onChange={() => toggleRow(item)}
            />
          </td>
        )}
        {columns.map((column, index) => (
          <td key={column.id} className={`px-4 ${padding} align-top ${column.className ?? ''}`}>
            {href && index === 0 ? (
              <Link
                to={href}
                {...(rowLabel ? { 'aria-label': rowLabel(item) } : {})}
                className="block after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand focus-visible:after:ring-inset"
              >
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

  const group = (node: GroupNode<T>, depth: number): ReactNode => {
    const expanded = open.has(node.id)
    return [
      <tr key={node.id} className="border-t border-line bg-canvas">
        <th scope="rowgroup" colSpan={columns.length + (selectable ? 1 : 0)} className="p-0 text-left font-semibold">
          <button
            type="button"
            aria-expanded={expanded}
            className="flex min-h-11 w-full items-center gap-2 px-4 text-left"
            style={{ paddingLeft: `${1 + depth * 1.5}rem` }}
            onClick={() => toggle(node.id)}
          >
            {expanded ? <ChevronDown className="size-4" aria-hidden="true" /> : <ChevronRight className="size-4" aria-hidden="true" />}
            {node.field}: {node.label}
            <span className="font-normal text-ink-soft">({node.count})</span>
          </button>
        </th>
      </tr>,
      ...(expanded ? [...node.children.flatMap((child) => group(child, depth + 1)), ...node.rows.map(row)] : []),
    ]
  }

  const counter =
    shown.length === 0
      ? '0 resultados'
      : grouped
        ? `${shown.length} resultados en ${tree.length} grupos`
        : `${(current - 1) * size + 1}–${(current - 1) * size + visible.length} de ${shown.length}`

  const searchBar = search && <SearchBar config={config} state={query} onChange={change} {...(searchPlaceholder ? { placeholder: searchPlaceholder } : {})} />
  const inHost = searchHost !== undefined
  const padding = dense ? 'py-1.5' : 'py-3'
  const showCounter = !(dense && pages === 1)

  return (
    <div className="flex flex-col gap-3">
      {inHost && title && <h1 className="sr-only">{title}</h1>}
      {inHost &&
        searchHost &&
        (searchBar || help) &&
        createPortal(
          <div className="flex min-w-0 flex-[1_1_20rem] items-center gap-1 sm:max-w-xl">
            {searchBar}
            {help && <HelpHint text={help} align="right" />}
          </div>,
          searchHost,
        )}
      {inHost && actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      <Card className="flex flex-col">
        {!inHost && (title || search || actions) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line p-4">
            {title && <CompactTitle title={title} {...(help ? { help } : {})} />}
            {searchBar}
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
        )}

        {chosen.length > 0 && bulkActions && (
          <div role="toolbar" aria-label="Acciones sobre la selección" className="flex flex-wrap items-center gap-2 bg-brand px-4 py-2 text-on-brand">
            <p role="status" className="mr-2 font-semibold">
              {chosen.length} {chosen.length === 1 ? 'seleccionado' : 'seleccionados'}
            </p>
            {bulkActions.map((action) => (
              <button
                key={action.id}
                type="button"
                className="min-h-11 rounded-control border border-white/60 px-3 text-sm font-semibold hover:bg-white/15"
                onClick={() => action.run(chosen, { clear })}
              >
                {action.label}
              </button>
            ))}
            {allRendered && shown.length > rendered.length && chosen.length < shown.length && (
              <button
                type="button"
                className="min-h-11 rounded-control px-3 text-sm underline hover:bg-white/15"
                onClick={() => setSelected(new Set(shown.map(rowKey)))}
              >
                Seleccionar los {shown.length}
              </button>
            )}
            <button
              type="button"
              aria-label="Quitar la selección"
              className="ml-auto flex size-11 items-center justify-center rounded-control hover:bg-white/15"
              onClick={clear}
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
        )}

        {showCounter && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-2 text-sm text-ink-soft">
            <p aria-live="polite">{counter}</p>
            {!grouped && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {rows.length > (sizes[0] ?? 0) && (
                  <div className="flex items-center gap-2">
                    <label htmlFor={sizeId}>Filas por página</label>
                    <Select
                      id={sizeId}
                      value={size}
                      onChange={(event) => {
                        setSize(Number(event.target.value))
                        setPage(1)
                      }}
                    >
                      {sizes.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
                {pages > 1 && (
                  <nav aria-label="Páginas de la tabla" className="flex items-center gap-2">
                    <Button variant="secondary" disabled={current === 1} onClick={() => setPage(current - 1)}>Anterior</Button>
                    <span>Página {current} de {pages}</span>
                    <Button variant="secondary" disabled={current === pages} onClick={() => setPage(current + 1)}>Siguiente</Button>
                  </nav>
                )}
              </div>
            )}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-xl text-left">
            <caption className="sr-only">{caption}</caption>
            <thead className="bg-canvas text-sm text-ink-soft">
              <tr>
                {selectable && (
                  <th scope="col" className="w-12 px-4 py-2">
                    <input
                      type="checkbox"
                      className="size-5 accent-brand"
                      aria-label="Seleccionar todo lo que se ve"
                      checked={allRendered}
                      ref={(box) => {
                        if (box) box.indeterminate = someRendered && !allRendered
                      }}
                      onChange={toggleRendered}
                      disabled={rendered.length === 0}
                    />
                  </th>
                )}
                {columns.map((column) => {
                  const sorted = order?.column === column.id ? order.direction : null
                  return (
                    <th
                      key={column.id}
                      scope="col"
                      aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
                      className={`px-4 py-2 font-semibold ${column.className ?? ''}`}
                    >
                      {column.sort ? (
                        <button type="button" className="inline-flex min-h-11 items-center gap-1.5 font-semibold" onClick={() => sortBy(column)}>
                          {column.label}
                          {sorted === 'asc' ? (
                            <ArrowUp className="size-4" aria-hidden="true" />
                          ) : sorted === 'desc' ? (
                            <ArrowDown className="size-4" aria-hidden="true" />
                          ) : (
                            <ChevronsUpDown className="size-4 opacity-50" aria-hidden="true" />
                          )}
                        </button>
                      ) : (
                        column.label
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>{grouped ? tree.map((node) => group(node, 0)) : visible.map(row)}</tbody>
          </table>
        </div>

        {shown.length === 0 &&
          (rows.length === 0 ? (
            <EmptyState icon={Inbox} title={emptyText} {...(emptyAction ? { action: emptyAction } : {})}>
              {emptyHelp}
            </EmptyState>
          ) : (
            <EmptyState
              icon={SearchX}
              title="Ningún resultado con esos criterios."
              {...(!isEmptyQuery(query)
                ? {
                    action: (
                      <>
                        <Button variant="secondary" onClick={() => change(withoutLast(query))}>Quitar el último criterio</Button>
                        <Button variant="secondary" onClick={() => change(emptyQuery)}>Quitar los criterios</Button>
                      </>
                    ),
                  }
                : {})}
            >
              Pruebe con menos criterios: quitar el último suele bastar.
            </EmptyState>
          ))}

      </Card>
    </div>
  )
}
