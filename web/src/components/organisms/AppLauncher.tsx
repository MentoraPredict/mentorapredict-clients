import { normalize } from '@mentorapredict/core/query/tableQuery'
import { Search } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { AppTile } from '@/components/molecules/AppTile'
import { messages } from '@/i18n/es-EC'
import type { Section } from '@/navigation/types'

/** Whether the keys are going to a field, where the "/" is just a character. */
const typingIn = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

export function AppLauncher({ sections }: { sections: Section[] }) {
  const headingId = useId()
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')

  // "/" jumps to the search, as in most of the tools people already know.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || typingIn(event.target)) return
      event.preventDefault()
      inputRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const wanted = normalize(query)
  const shown = wanted === '' ? sections : sections.filter((section) => normalize(`${section.label} ${section.description}`).includes(wanted))

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <h2 id={headingId} className="text-xl font-bold">
        {messages.home.apps}
      </h2>
      {sections.length === 0 ? (
        <p className="text-ink-soft">{messages.home.empty}</p>
      ) : (
        <>
          <div role="search" className="relative">
            <label htmlFor={inputId} className="sr-only">
              {messages.home.search.label}
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
            <input
              ref={inputRef}
              id={inputId}
              type="search"
              autoComplete="off"
              value={query}
              placeholder={messages.home.search.placeholder}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setQuery('')
              }}
              className="min-h-12 w-full rounded-card border border-control bg-sheet py-2 pr-4 pl-10 text-ink focus:border-brand"
            />
          </div>
          {shown.length === 0 ? (
            <p role="status" className="rounded-card border border-line bg-sheet p-6 text-center text-ink-soft">
              {messages.home.search.none} «{query.trim()}».
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] sm:gap-3">
              {shown.map((section) => (
                <li key={section.id}>
                  <AppTile section={section} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
