import type { Failure } from '@mentorapredict/core/api'
import {
  actionText,
  addNote,
  fieldText,
  hasValues,
  MAX_ENTRIES,
  MAX_NOTE,
  readHistory,
  type HistoryChange,
  type HistoryEntry,
} from '@mentorapredict/core/history'
import { FAILURE_TEXTS } from '@mentorapredict/core/identity/failures'
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Skeleton } from '@/components/atoms/Skeleton'
import { Alert } from '@/components/molecules/Alert'

const time = new Intl.DateTimeFormat('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false })
const date = new Intl.DateTimeFormat('es-EC', { day: 'numeric', month: 'long' })
const dateWithYear = new Intl.DateTimeFormat('es-EC', { dateStyle: 'long' })

function dayName(at: string) {
  const day = new Date(at)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (day.toDateString() === today.toDateString()) return 'Hoy'
  if (day.toDateString() === yesterday.toDateString()) return 'Ayer'
  return (day.getFullYear() === today.getFullYear() ? date : dateWithYear).format(day)
}

/** The entries come ordered, so the ones of a day are together. */
function byDay(entries: readonly HistoryEntry[]) {
  const days: { name: string; entries: HistoryEntry[] }[] = []
  for (const entry of entries) {
    const name = dayName(entry.at)
    const last = days.at(-1)
    if (last?.name === name) last.entries.push(entry)
    else days.push({ name, entries: [entry] })
  }
  return days
}

const FILTERS = {
  all: { label: 'Todo', matches: () => true },
  changes: { label: 'Cambios', matches: (entry: HistoryEntry) => !!entry.action },
  notes: { label: 'Notas', matches: (entry: HistoryEntry) => !entry.action },
}

/** Lets the view of the record take back the values that some fields had. */
export interface Recovery {
  fields: readonly string[]
  apply: (values: Record<string, string>) => void
}

function Change({ change }: { change: HistoryChange }) {
  const { field, before, after } = change
  return (
    <div className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] gap-2 px-2.5 py-1.5">
      <dt className="text-ink-soft">{fieldText(field)}</dt>
      <dd>
        {hasValues(change) ? (
          <>
            {before && (
              <>
                <del className="rounded-control bg-danger-soft px-1 text-danger">
                  <span className="sr-only">Antes: </span>
                  {before}
                </del>
                <span aria-hidden="true"> → </span>
              </>
            )}
            <ins className="rounded-control bg-success-soft px-1 font-semibold no-underline">
              <span className="sr-only"> Ahora: </span>
              {after || 'vacío'}
            </ins>
          </>
        ) : (
          'cambiado'
        )}
      </dd>
    </div>
  )
}

function Entry({ entry, recovery }: { entry: HistoryEntry; recovery?: Recovery }) {
  const { at, authorId, authorName, action, changes, note } = entry
  const author = authorName || authorId
  const previous = changes.filter(({ field, before }) => before && recovery?.fields.includes(field))

  return (
    <li className="group relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-2.5 pb-4 break-words">
      {/* The line that joins one entry with the next one. */}
      <span aria-hidden="true" className="absolute top-10 bottom-1 left-[1.075rem] w-0.5 bg-line group-last:hidden" />
      <span
        aria-hidden="true"
        className="flex size-9 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand uppercase"
      >
        {author.slice(0, 2)}
      </span>
      <div className="min-w-0">
        <p className="text-sm text-ink-soft">
          <span className="font-semibold text-ink">{author}</span>
          {' · '}
          <time dateTime={at}>{time.format(new Date(at))}</time>
        </p>
        {action && <p className="font-semibold">{actionText(action)}</p>}
        {changes.length > 0 && (
          <dl className="mt-1.5 divide-y divide-line rounded-control border border-line text-sm">
            {changes.map((change) => (
              <Change key={change.field} change={change} />
            ))}
          </dl>
        )}
        {recovery && previous.length > 0 && (
          <button
            type="button"
            className="mt-1 min-h-8 text-sm font-semibold text-brand underline"
            onClick={() => recovery.apply(Object.fromEntries(previous.map(({ field, before }) => [field, before!])))}
          >
            Usar los valores anteriores
          </button>
        )}
        {/* Always as text: React does not read it as HTML. */}
        {note && (
          <p className="mt-1 rounded-card rounded-tl-none border border-warning/30 bg-warning-soft px-3 py-2 whitespace-pre-line">
            {note}
          </p>
        )}
      </div>
    </li>
  )
}

type HistoryData = { entries: HistoryEntry[] }

function NoteForm({ path, onAdded }: { path: string; onAdded: () => void }) {
  const id = useId()
  const api = useApi()
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)
  const [rejected, setRejected] = useState<Failure | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (sending || !note.trim()) return
    setSending(true)
    setRejected(null)
    const answer = await addNote(api, path, note.trim())
    setSending(false)
    if (!answer.ok) return setRejected(answer.failure)
    setNote('')
    onAdded()
  }

  return (
    <>
      <form onSubmit={(event) => void submit(event)} className="rounded-card border border-control">
        <label htmlFor={`${id}-note`} className="sr-only">
          Nota
        </label>
        <textarea
          id={`${id}-note`}
          aria-describedby={`${id}-hint`}
          placeholder="Escriba una nota para otros administradores…"
          className="block min-h-20 w-full resize-y rounded-t-card bg-sheet px-3 py-2 text-ink read-only:bg-canvas"
          value={note}
          onChange={(event) => {
            setNote(event.target.value)
            setRejected(null)
          }}
          maxLength={MAX_NOTE}
          readOnly={sending}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-card border-t border-line bg-canvas p-2">
          <p id={`${id}-hint`} className="text-xs text-ink-soft">
            No se edita ni se borra. Sin contraseñas.{' '}
            <span aria-hidden="true">
              {note.length}/{MAX_NOTE}
            </span>
          </p>
          <Button type="submit" busy={sending} disabled={!note.trim()}>
            {sending ? 'Añadiendo…' : 'Añadir nota'}
          </Button>
        </div>
      </form>
      {rejected && (
        <Alert tone="danger" focus title="No se guardó la nota">
          <p>{FAILURE_TEXTS[rejected].body}</p>
        </Alert>
      )}
    </>
  )
}

interface HistoryStateProps {
  result: ReturnType<typeof useQuery<HistoryData>>['result']
  /** The service of this record keeps no history. */
  without: boolean
  onRetry: () => void
}

/** What the history says when it has no entries to list. */
function HistoryState({ result, without, onRetry }: HistoryStateProps) {
  if (without) return <p className="py-4 text-center text-ink-soft">El historial de este registro todavía no está disponible.</p>
  if (!result) {
    return (
      <div role="status" aria-label="Cargando el historial" className="flex flex-col gap-3">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    )
  }
  if (!result.ok) {
    return (
      <Alert tone="danger" title="No se pudo cargar el historial">
        <p>{FAILURE_TEXTS[result.failure].body}</p>
        <Button variant="secondary" onClick={onRetry}>
          Reintentar
        </Button>
      </Alert>
    )
  }
  return result.data.entries.length === 0 ? <p className="py-4 text-center text-ink-soft">Todavía no hay cambios ni notas.</p> : null
}

interface EntryListProps {
  entries: HistoryData['entries']
  filter: keyof typeof FILTERS
  onFilter: (filter: keyof typeof FILTERS) => void
  recovery?: Recovery
}

function EntryList({ entries, filter, onFilter, recovery }: EntryListProps) {
  const shown = entries.filter(FILTERS[filter].matches)
  return (
    <>
      <div role="group" aria-label="Mostrar" className="flex flex-wrap gap-1.5">
        {(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            className="min-h-8 rounded-full border border-line px-3 text-sm aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:font-semibold aria-pressed:text-brand"
            onClick={() => onFilter(key)}
          >
            {FILTERS[key].label}
          </button>
        ))}
      </div>
      {shown.length === 0 && <p className="py-4 text-center text-ink-soft">No hay entradas de este tipo.</p>}
      {byDay(shown).map((day) => (
        <div key={day.name}>
          <h3 className="mb-2 flex items-center gap-2.5 text-xs font-bold tracking-wide text-ink-soft uppercase before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
            {day.name}
          </h3>
          <ol aria-label={`Cambios y notas: ${day.name}`}>
            {day.entries.map((entry) => (
              <Entry key={entry.id} entry={entry} recovery={recovery} />
            ))}
          </ol>
        </div>
      ))}
      {entries.length >= MAX_ENTRIES && (
        <p className="text-sm text-ink-soft">Se muestran las {MAX_ENTRIES} entradas más recientes.</p>
      )}
    </>
  )
}

interface RecordHistoryProps {
  /** History of one record. Give the component a `key` of the record when it can change. */
  path: string
  /** Change it to read again after the screen modified the record. */
  version?: number
  recovery?: Recovery
  /** The view of the record. On wide screens the history stays beside it. */
  children?: ReactNode
}

/**
 * Changes and notes of one record, to put beside any view that needs them. Notes cannot be edited or
 * removed. Only an administrator reaches the views that use it.
 */
export function RecordHistory({ path, version = 0, recovery, children }: RecordHistoryProps) {
  const id = useId()
  const api = useApi()
  const load = useCallback(() => readHistory(api, path), [api, path])
  const { result, reload } = useQuery(load)
  const [filter, setFilter] = useState<keyof typeof FILTERS>('all')
  const seen = useRef(version)

  useEffect(() => {
    if (seen.current === version) return
    seen.current = version
    reload()
  }, [version, reload])

  // A record whose service keeps no history answers like an unknown route: there is nothing to read or to add.
  const without = result !== null && !result.ok && (result.failure === 'not-found' || result.failure === 'forbidden')
  const entries = result?.ok ? result.data.entries : []

  const panel = (
    <Card className="min-w-0">
      <section aria-labelledby={`${id}-title`}>
        <div className="px-4 py-3">
          <h2 id={`${id}-title`} className="text-lg font-bold">
            Historial y notas
            {entries.length > 0 && <span className="ml-1.5 text-xs font-normal text-ink-soft">({entries.length})</span>}
          </h2>
        </div>

        <div className="flex flex-col gap-4 border-t border-line px-4 py-4">
          {!without && <NoteForm path={path} onAdded={reload} />}
          <HistoryState result={result} without={without} onRetry={reload} />
          {entries.length > 0 && <EntryList entries={entries} filter={filter} onFilter={setFilter} recovery={recovery} />}
        </div>
      </section>
    </Card>
  )

  if (children === undefined) return panel
  return (
    // Only on a very wide screen (more than a normal window at 100 % zoom) the history stays on the right, in
    // sight while the record is read; otherwise it goes below. It is never folded: a change that nobody sees
    // is a change that nobody checks.
    <div className="grid items-start gap-6 min-[2200px]:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
      <div className="min-w-0 min-[2200px]:sticky min-[2200px]:top-20 min-[2200px]:max-h-[calc(100dvh-6rem)] min-[2200px]:overflow-y-auto">{panel}</div>
    </div>
  )
}
