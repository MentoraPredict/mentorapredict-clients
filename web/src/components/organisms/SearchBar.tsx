import {
  addSearch,
  facetsOf,
  toggleFilter,
  toggleGroup,
  withoutSearch,
  type FilterOption,
  type QueryState,
  type SearchConfig,
  type TextSearch,
} from '@mentorapredict/core/query/tableQuery'
import { Layers, ListFilter, Search, X } from 'lucide-react'
import { Fragment, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Dialog } from '@/components/molecules/Dialog'

interface SearchBarProps<T> {
  config: SearchConfig<T>
  state: QueryState
  onChange: (next: QueryState) => void
  placeholder?: string | undefined
}

/** The filter options by group, in the order of the list. */
function byGroup<T>(filters: readonly FilterOption<T>[]) {
  const groups = new Map<string, FilterOption<T>[]>()
  for (const option of filters) groups.set(option.group, [...(groups.get(option.group) ?? []), option])
  return [...groups]
}

/**
 * The search bar of a list, as in Odoo: a text becomes a chip when it is accepted, the arrow opens
 * the filters and the groupings, and each chip can be removed on its own. It only shows and changes
 * a `QueryState`: the list decides what to do with it (see `tableQuery`).
 */
export function SearchBar<T>({ config, state, onChange, placeholder = 'Buscar…' }: SearchBarProps<T>) {
  const id = useId()
  const [text, setText] = useState('')
  const [highlighted, setHighlighted] = useState(0)
  /** The text that is being corrected: it left its chip and goes back to the chip if Escape is pressed. */
  const [editing, setEditing] = useState<TextSearch | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [panel, setPanel] = useState<'filters' | 'groups' | null>(null)
  const facets = facetsOf(config, state)
  const filters = byGroup(config.filters ?? [])
  const groups = config.groups ?? []
  // The first suggestion looks in every field, the next ones in one field.
  const suggestions = [{ fieldId: null as string | null, label: 'Todo' }, ...config.fields.map(({ id: fieldId, label }) => ({ fieldId, label }))]
  const suggesting = text.trim() !== ''
  const highlightedField = () => suggestions[highlighted]?.fieldId ?? null

  const accept = (fieldId: string | null) => {
    onChange(addSearch(state, fieldId, text))
    setText('')
    setHighlighted(0)
    setEditing(null)
  }

  /** The chip of a text goes back to the box, so that it can be corrected where it was. */
  const edit = (fieldId: string | null, value: string) => {
    const next = withoutSearch(state, fieldId, value)
    // A text that was being written is not lost: it becomes a chip, as if Enter had been pressed.
    onChange(addSearch(next, highlightedField(), text))
    setText(value)
    setEditing({ fieldId, text: value })
    setHighlighted(Math.max(0, suggestions.findIndex((suggestion) => suggestion.fieldId === fieldId)))
    inputRef.current?.focus()
  }

  const move = (step: number) => setHighlighted((current) => (current + step + suggestions.length) % suggestions.length)

  /** Leaving a correction with Escape keeps what there was. */
  const cancel = () => {
    if (editing) onChange(addSearch(state, editing.fieldId, editing.text))
    setEditing(null)
    setText('')
  }

  const dropLast = () => {
    const last = facets.at(-1)
    if (last) onChange(last.without(state))
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      if (suggesting) accept(highlightedField())
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && suggesting) {
      event.preventDefault()
      move(event.key === 'ArrowDown' ? 1 : -1)
    } else if (event.key === 'Escape') {
      cancel()
    } else if (event.key === 'Backspace' && text === '') {
      dropLast()
    }
  }

  const listId = `${id}-suggestions`

  return (
    <div role="search" className="relative min-w-0 flex-[1_1_16rem]">
      <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-control border border-control bg-sheet px-3 py-1 focus-within:border-brand">
        <Search className="size-4 shrink-0 text-ink-soft" aria-hidden="true" />
        {facets.map((facet) => (
          <span key={facet.id} className="inline-flex items-center gap-1 rounded-full bg-brand-soft py-0.5 pr-1 pl-3 text-sm text-brand">
            <span className="font-semibold">{facet.title}:</span>
            {facet.kind === 'search' ? (
              // Each text is its own button, to correct that one.
              facet.values.map((value, index) => (
                <Fragment key={`${index}-${value}`}>
                  {index > 0 && <span aria-hidden="true">o</span>}
                  <button
                    type="button"
                    aria-label={`Editar ${facet.title}: ${value}`}
                    title="Corregir"
                    className="rounded px-1 hover:bg-brand/10"
                    onClick={() => edit(facet.fieldId ?? null, value)}
                  >
                    {value}
                  </button>
                </Fragment>
              ))
            ) : (
              <button
                type="button"
                aria-label={`Editar ${facet.title}: ${facet.values.join(' o ')}`}
                title="Corregir"
                className="rounded px-1 hover:bg-brand/10"
                onClick={() => setPanel(facet.kind === 'filter' ? 'filters' : 'groups')}
              >
                {facet.values.join(' o ')}
              </button>
            )}
            <button
              type="button"
              aria-label={`Quitar ${facet.title}: ${facet.values.join(' o ')}`}
              className="flex size-6 items-center justify-center rounded-full hover:bg-brand/10"
              onClick={() => onChange(facet.without(state))}
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          role="combobox"
          aria-label="Buscar"
          aria-autocomplete="list"
          aria-expanded={suggesting}
          aria-controls={listId}
          aria-activedescendant={suggesting ? `${id}-option-${highlighted}` : undefined}
          autoComplete="off"
          className="min-h-9 min-w-32 flex-1 bg-transparent text-ink outline-none"
          placeholder={facets.length === 0 ? placeholder : ''}
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            // While a text is corrected, it keeps looking in the field where it was. Emptying the box ends the correction.
            if (event.target.value === '') setEditing(null)
            if (!editing || event.target.value === '') setHighlighted(0)
          }}
          onKeyDown={onKeyDown}
        />
        {filters.length > 0 && (
          <PanelButton label="Filtros" count={state.filters.length} expanded={panel === 'filters'} onClick={() => setPanel('filters')}>
            <ListFilter className="size-5" aria-hidden="true" />
          </PanelButton>
        )}
        {groups.length > 0 && (
          <PanelButton label="Agrupar por" count={state.groupBy.length} expanded={panel === 'groups'} onClick={() => setPanel('groups')}>
            <Layers className="size-5" aria-hidden="true" />
          </PanelButton>
        )}
      </div>

      {suggesting && (
        <ul id={listId} role="listbox" aria-label="Dónde buscar" className="absolute inset-x-0 z-20 mt-1 overflow-hidden rounded-card border border-line bg-sheet py-1 shadow-lg">
          {suggestions.map(({ fieldId, label }, index) => (
            <li
              key={fieldId ?? 'all'}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={index === highlighted}
              className={`flex min-h-11 cursor-pointer items-center px-4 ${index === highlighted ? 'bg-brand-soft' : 'hover:bg-canvas'}`}
              onMouseEnter={() => setHighlighted(index)}
              onMouseDown={(event) => {
                event.preventDefault()
                accept(fieldId)
              }}
            >
              {fieldId === null ? 'Buscar en todo' : `Buscar en ${label.toLowerCase()}`}: <strong className="ml-1 break-all">{text.trim()}</strong>
            </li>
          ))}
        </ul>
      )}

      {panel === 'filters' && (
        <Dialog title="Filtros" onClose={() => setPanel(null)}>
          <div className="flex flex-col gap-4">
            {filters.map(([group, options]) => (
              <fieldset key={group} className="flex flex-col">
                <legend className="mb-1 text-sm font-semibold text-ink-soft">{group}</legend>
                {options.map((option) => (
                  <label key={option.id} className="flex min-h-11 items-center gap-3">
                    <input
                      type="checkbox"
                      className="size-4 accent-brand"
                      checked={state.filters.includes(option.id)}
                      onChange={() => onChange(toggleFilter(state, option.id))}
                    />
                    {option.label}
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
        </Dialog>
      )}

      {panel === 'groups' && (
        <Dialog title="Agrupar por" onClose={() => setPanel(null)}>
          <p className="mb-2 text-sm text-ink-soft">Si elige más de uno, se agrupa en ese orden.</p>
          <div className="flex flex-col">
            {groups.map((group) => (
              <label key={group.id} className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  className="size-4 accent-brand"
                  checked={state.groupBy.includes(group.id)}
                  onChange={() => onChange(toggleGroup(state, group.id))}
                />
                {group.label}
              </label>
            ))}
          </div>
        </Dialog>
      )}
    </div>
  )
}

interface PanelButtonProps {
  label: string
  /** How many options of this panel are in use. */
  count: number
  expanded: boolean
  onClick: () => void
  children: ReactNode
}

/** An icon that opens a panel of the search bar. The number says how many options are in use. */
function PanelButton({ label, count, expanded, onClick, children }: PanelButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={count > 0 ? `${label}, ${count} ${count === 1 ? 'activo' : 'activos'}` : label}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      onClick={onClick}
      className="relative flex size-9 shrink-0 items-center justify-center rounded-control text-ink-soft hover:bg-canvas hover:text-ink"
    >
      {children}
      {count > 0 && (
        <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[0.65rem] leading-4 font-bold text-on-brand">
          {count}
        </span>
      )}
    </button>
  )
}
