import type { Direction } from '@mentorapredict/core/query/tableQuery'
import type { ReactNode } from 'react'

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

export interface Order {
  column: string
  direction: Direction
}
