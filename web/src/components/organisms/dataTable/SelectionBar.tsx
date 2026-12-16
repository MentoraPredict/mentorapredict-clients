import { X } from 'lucide-react'
import type { BulkAction } from './types'
import type { Selection } from './useSelection'

/** What can be done with the rows that the person selected. */
export function SelectionBar<T>({ actions, selection, total }: { actions: readonly BulkAction<T>[]; selection: Selection<T>; total: number }) {
  const { chosen, rendered, allRendered, clear, selectShown } = selection
  if (chosen.length === 0 || actions.length === 0) return null
  // Only when everything in sight is selected and there is more out of sight.
  const offersTheRest = allRendered && total > rendered.length && chosen.length < total

  return (
    <div role="toolbar" aria-label="Acciones sobre la selección" className="flex flex-wrap items-center gap-2 bg-brand px-4 py-2 text-on-brand">
      <p role="status" className="mr-2 font-semibold">
        {chosen.length} {chosen.length === 1 ? 'seleccionado' : 'seleccionados'}
      </p>
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          className="min-h-11 rounded-control border border-white/60 px-3 text-sm font-semibold hover:bg-white/15"
          onClick={() => action.run(chosen, { clear })}
        >
          {action.label}
        </button>
      ))}
      {offersTheRest && (
        <button type="button" className="min-h-11 rounded-control px-3 text-sm underline hover:bg-white/15" onClick={selectShown}>
          Seleccionar los {total}
        </button>
      )}
      <button type="button" aria-label="Quitar la selección" className="ml-auto flex size-11 items-center justify-center rounded-control hover:bg-white/15" onClick={clear}>
        <X className="size-5" aria-hidden="true" />
      </button>
    </div>
  )
}
