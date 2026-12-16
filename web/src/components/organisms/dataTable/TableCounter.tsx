import { useId, useMemo } from 'react'
import { Button } from '@/components/atoms/Button'
import { Select } from '@/components/atoms/Select'

const PAGE_SIZES = [10, 15, 25, 50, 100]

interface CounterProps {
  /** How many rows pass the search. */
  total: number
  /** How many rows there are without a search. */
  available: number
  /** How many groups the rows are in; none when the list is not grouped. */
  groups: number
  size: number
  initialSize: number
  pages: number
  current: number
  onPage: (page: number) => void
  onSize: (size: number) => void
}

function summary({ total, groups, current, size }: CounterProps): string {
  if (total === 0) return '0 resultados'
  if (groups > 0) return `${total} resultados en ${groups} grupos`
  return `${(current - 1) * size + 1}–${Math.min(current * size, total)} de ${total}`
}

/** How many results there are and, for a list without groups, the pages and their size. */
export function TableCounter(props: CounterProps) {
  const { available, groups, size, initialSize, pages, current, onPage, onSize } = props
  const sizeId = useId()
  const sizes = useMemo(() => [...new Set([...PAGE_SIZES, initialSize])].sort((a, b) => a - b), [initialSize])

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-2 text-sm text-ink-soft">
      <p aria-live="polite">{summary(props)}</p>
      {groups === 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {available > (sizes[0] ?? 0) && (
            <div className="flex items-center gap-2">
              <label htmlFor={sizeId}>Filas por página</label>
              <Select id={sizeId} value={size} onChange={(event) => onSize(Number(event.target.value))}>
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
              <Button variant="secondary" disabled={current === 1} onClick={() => onPage(current - 1)}>Anterior</Button>
              <span>Página {current} de {pages}</span>
              <Button variant="secondary" disabled={current === pages} onClick={() => onPage(current + 1)}>Siguiente</Button>
            </nav>
          )}
        </div>
      )}
    </div>
  )
}
