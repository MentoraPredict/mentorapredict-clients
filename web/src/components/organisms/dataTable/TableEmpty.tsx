import { Inbox, SearchX } from 'lucide-react'
import type { ReactNode } from 'react'
import { emptyQuery, isEmptyQuery, withoutLast, type QueryState } from '@mentorapredict/core/query/tableQuery'
import { Button } from '@/components/atoms/Button'
import { EmptyState } from '@/components/molecules/EmptyState'

/** What is said when there is no row to show: nothing exists yet, or the search left everything out. */
export function TableEmpty({
  shown,
  none,
  query,
  onSearch,
  text,
  help,
  action,
}: {
  /** How many rows are shown; with any, there is nothing to say. */
  shown: number
  /** There is nothing to list at all. */
  none: boolean
  query: QueryState
  onSearch: (next: QueryState) => void
  text: string
  help?: string | undefined
  action?: ReactNode
}) {
  if (shown > 0) return null
  if (none) {
    return (
      <EmptyState icon={Inbox} title={text} {...(action ? { action } : {})}>
        {help}
      </EmptyState>
    )
  }
  const release = (
    <>
      <Button variant="secondary" onClick={() => onSearch(withoutLast(query))}>Quitar el último criterio</Button>
      <Button variant="secondary" onClick={() => onSearch(emptyQuery)}>Quitar los criterios</Button>
    </>
  )
  return (
    <EmptyState icon={SearchX} title="Ningún resultado con esos criterios." {...(isEmptyQuery(query) ? {} : { action: release })}>
      Pruebe con menos criterios: quitar el último suele bastar.
    </EmptyState>
  )
}
