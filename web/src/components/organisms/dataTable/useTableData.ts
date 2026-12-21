import {
  emptyQuery,
  filterRows,
  groupRows,
  sortRows,
  type QueryState,
  type SearchConfig,
} from '@mentorapredict/core/query/tableQuery'
import { useMemo, useState } from 'react'
import type { Column, Order } from './types'

/** What the list shows: the search, the order and the page that the person is in. */
export function useTableData<T>(rows: readonly T[], columns: readonly Column<T>[], config: SearchConfig<T>, initialSize: number) {
  const [query, setQuery] = useState<QueryState>(emptyQuery)
  const [order, setOrder] = useState<Order | null>(null)
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(initialSize)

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

  const search = (next: QueryState) => {
    setQuery(next)
    setPage(1)
  }

  const resize = (next: number) => {
    setSize(next)
    setPage(1)
  }

  /** Ascending, then descending, then the order of the server again. */
  const sortBy = (column: string) => {
    setPage(1)
    setOrder((previous) => {
      if (previous?.column !== column) return { column, direction: 'asc' }
      return previous.direction === 'asc' ? { column, direction: 'desc' } : null
    })
  }

  return { query, order, shown, tree, grouped, size, pages, current, visible, setPage, search, resize, sortBy }
}
