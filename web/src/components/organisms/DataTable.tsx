import { type SearchConfig } from '@mentorapredict/core/query/tableQuery'
import type { ReactNode } from 'react'
import { Card } from '@/components/atoms/Card'
import { SearchBar } from './SearchBar'
import { SelectionBar } from './dataTable/SelectionBar'
import { TableBody } from './dataTable/TableBody'
import { TableCounter } from './dataTable/TableCounter'
import { TableEmpty } from './dataTable/TableEmpty'
import { TableHead } from './dataTable/TableHead'
import { CardHeader, HostedHeader } from './dataTable/TableHeader'
import type { BulkAction, Column } from './dataTable/types'
import { selectAllOf, useSelection } from './dataTable/useSelection'
import { useTableData } from './dataTable/useTableData'

export type { BulkAction, Column }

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

const PAGE_SIZE = 15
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
  pageSize = PAGE_SIZE,
  rowHref,
}: DataTableProps<T>) {
  const config = (search ?? NO_CONFIG) as SearchConfig<T>
  const data = useTableData(rows, columns, config, pageSize)
  const selection = useSelection(data, rowKey)
  const actionsOnRows = bulkActions ?? []
  const selectable = actionsOnRows.length > 0

  const change: typeof data.search = (next) => {
    data.search(next)
    // A selection that the search then hides would act on rows that nobody sees.
    selection.clear()
  }

  const searchBar = search && <SearchBar config={config} state={data.query} onChange={change} placeholder={searchPlaceholder} />
  const header = { title, help, searchBar, actions }
  const inHost = searchHost !== undefined
  // A short table inside a screen needs no counter.
  const showCounter = !dense || data.pages > 1
  const selectAll = selectable ? selectAllOf(selection) : undefined
  const rowSettings = { columns, rowKey, rowLabel, rowHref, selectable, selection, padding: dense ? 'py-1.5' : 'py-3' }

  return (
    <div className="flex flex-col gap-3">
      {inHost && <HostedHeader {...header} host={searchHost} />}
      <Card className="flex flex-col">
        {!inHost && <CardHeader {...header} />}
        <SelectionBar actions={actionsOnRows} selection={selection} total={data.shown.length} />
        {showCounter && (
          <TableCounter
            total={data.shown.length}
            available={rows.length}
            groups={data.tree.length}
            size={data.size}
            initialSize={pageSize}
            pages={data.pages}
            current={data.current}
            onPage={data.setPage}
            onSize={data.resize}
          />
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-xl text-left">
            <caption className="sr-only">{caption}</caption>
            <TableHead columns={columns} order={data.order} onSort={data.sortBy} selectAll={selectAll} />
            <TableBody tree={data.tree} rows={data.visible} settings={rowSettings} />
          </table>
        </div>
        <TableEmpty
          shown={data.shown.length}
          none={rows.length === 0}
          query={data.query}
          onSearch={change}
          text={emptyText}
          help={emptyHelp}
          action={emptyAction}
        />
      </Card>
    </div>
  )
}
