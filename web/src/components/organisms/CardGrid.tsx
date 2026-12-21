import { emptyQuery, filterRows, isEmptyQuery, type QueryState, type SearchConfig } from '@mentorapredict/core/query/tableQuery'
import { useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { Card } from '@/components/atoms/Card'
import { HelpHint } from '@/components/molecules/HelpHint'
import { SearchBar } from './SearchBar'

interface CardGridProps<T> {
  /** The title of the list. The breadcrumbs already say it, so it is only read by a screen reader. */
  title: string
  items: readonly T[]
  itemKey: (item: T) => string
  /** Where the whole card leads: it is one link, so there is a single way in for the mouse and the keyboard. */
  itemHref: (item: T) => string
  /** What a screen reader says for the card. */
  itemLabel: (item: T) => string
  /** What is drawn inside the card. Keep it short: the details are in the page of the item. */
  card: (item: T) => ReactNode
  search: SearchConfig<T>
  searchPlaceholder?: string
  /** The place in front of the breadcrumbs for the search bar and the "?" (the `actionsHost` of the workspace). */
  searchHost: HTMLElement | null
  help?: string
  /** What to say when there is nothing to list. */
  emptyText: string
}

/**
 * Cards in a grid with the search bar of the lists, in the same place as every list (in front of the
 * breadcrumbs). Meant for items that are looked at more than compared, such as the modules: if there are many
 * columns of data, use `DataTable`.
 */
export function CardGrid<T>({ title, items, itemKey, itemHref, itemLabel, card, search, searchPlaceholder, searchHost, help, emptyText }: CardGridProps<T>) {
  const [query, setQuery] = useState<QueryState>(emptyQuery)
  const shown = useMemo(() => filterRows(items, search, query), [items, search, query])

  return (
    <div className="flex flex-col gap-3">
      <h1 className="sr-only">{title}</h1>
      {searchHost &&
        createPortal(
          <div className="flex min-w-0 flex-[1_1_20rem] items-center gap-1 sm:max-w-xl">
            <SearchBar config={search} state={query} onChange={setQuery} {...(searchPlaceholder ? { placeholder: searchPlaceholder } : {})} />
            {help && <HelpHint text={help} align="right" />}
          </div>,
          searchHost,
        )}
      <p aria-live="polite" className="sr-only">
        {shown.length === 1 ? '1 resultado' : `${shown.length} resultados`}
      </p>
      {shown.length === 0 ? (
        <p className="rounded-card border border-line bg-sheet p-6 text-center text-ink-soft">
          {items.length === 0 || isEmptyQuery(query) ? emptyText : 'Nada coincide con la búsqueda.'}
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((item) => (
            <li key={itemKey(item)}>
              <Card className="relative h-full hover:bg-canvas">
                <Link
                  to={itemHref(item)}
                  aria-label={itemLabel(item)}
                  className="flex h-full flex-col gap-2 p-5 after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand focus-visible:after:ring-inset"
                >
                  {card(item)}
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
