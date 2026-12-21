import type { Direction } from '@mentorapredict/core/query/tableQuery'
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import type { Column, Order } from './types'

const SORT_ICONS = { asc: ArrowUp, desc: ArrowDown }
const ARIA_SORT = { asc: 'ascending', desc: 'descending' } as const

function ColumnHeader<T>({ column, sorted, onSort }: { column: Column<T>; sorted: Direction | null; onSort: (column: string) => void }) {
  const Icon = sorted ? SORT_ICONS[sorted] : ChevronsUpDown
  return (
    <th scope="col" aria-sort={sorted ? ARIA_SORT[sorted] : undefined} className={`px-4 py-2 font-semibold ${column.className ?? ''}`}>
      {column.sort ? (
        <button type="button" className="inline-flex min-h-11 items-center gap-1.5 font-semibold" onClick={() => onSort(column.id)}>
          {column.label}
          <Icon className={sorted ? 'size-4' : 'size-4 opacity-50'} aria-hidden="true" />
        </button>
      ) : (
        column.label
      )}
    </th>
  )
}

/** The box that selects, or releases, everything that is in sight. */
export interface SelectAll {
  checked: boolean
  partly: boolean
  disabled: boolean
  onChange: () => void
}

export function TableHead<T>({
  columns,
  order,
  onSort,
  selectAll,
}: {
  columns: readonly Column<T>[]
  order: Order | null
  onSort: (column: string) => void
  /** Only when the rows can be selected. */
  selectAll?: SelectAll | undefined
}) {
  return (
    <thead className="bg-canvas text-sm text-ink-soft">
      <tr>
        {selectAll && (
          <th scope="col" className="w-12 px-4 py-2">
            <input
              type="checkbox"
              className="size-5 accent-brand"
              aria-label="Seleccionar todo lo que se ve"
              checked={selectAll.checked}
              ref={(box) => {
                if (box) box.indeterminate = selectAll.partly
              }}
              onChange={selectAll.onChange}
              disabled={selectAll.disabled}
            />
          </th>
        )}
        {columns.map((column) => (
          <ColumnHeader key={column.id} column={column} sorted={order?.column === column.id ? order.direction : null} onSort={onSort} />
        ))}
      </tr>
    </thead>
  )
}
