import { changesToXml, countChanges } from '@mentorapredict/core/orm/viewXml'
import { useState } from 'react'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { customizations } from '@/views/ViewsContext'
import { ViewDiffDialog } from './ViewDiffDialog'

const dateOf = (at: string) => new Date(at).toLocaleString('es-EC', { dateStyle: 'short', timeStyle: 'medium' })

/** One of the three versions that the history shows. */
interface Version {
  key: 'original' | 'previous' | 'current'
  name: string
  /** What it is, in words. */
  note: string
  /** When it was saved. Empty for the original, which was never saved: it is how the modules left the view. */
  at?: string
  /** The changes of the person in that version, as XML. */
  xml: string
  /** The id of the saved version, to go back to it. */
  id?: string
}

interface HistoryProps {
  viewId: string
  /** The changes that are applied now, as the XML of the editor. */
  current: string
}

/**
 * The history of a view has three versions and no more: the **original** (as the modules left it, without changes of the
 * person), the **previous** one (what was applied before the last change) and the **current** one. A version is compared with
 * the current one in a window, and going back to it is one button there. Going back saves a new version, so it can be undone.
 */
export function ViewHistory({ viewId, current }: HistoryProps) {
  const original = changesToXml(viewId, [])
  const saved = customizations.versionsOf(viewId)
  // The latest version that is not what is applied now: what the view was before its last change.
  const before = saved.find((version) => version.xml !== current)
  const [comparing, setComparing] = useState<Version | null>(null)
  const [problems, setProblems] = useState<string[]>([])
  const [done, setDone] = useState('')

  const rows: Version[] = [
    { key: 'original', name: 'Original', note: 'Como la dejaron los módulos, sin cambios propios.', xml: original },
    ...(before && before.xml !== original
      ? [{ key: 'previous' as const, name: 'Anterior', note: before.note, at: before.at, xml: before.xml, id: before.id }]
      : []),
    { key: 'current', name: 'Actual', note: 'Lo que está aplicado ahora.', xml: current },
  ]

  const restore = (version: Version) => {
    setComparing(null)
    if (version.key === 'original') {
      customizations.reset(viewId)
      setProblems([])
      setDone('Se volvió a la versión original.')
      return
    }
    const result = customizations.restore(version.id ?? '')
    if (result.ok) {
      setProblems([])
      setDone(`Se volvió a la versión anterior (${version.note}).`)
    } else {
      setDone('')
      setProblems(result.errors)
    }
  }

  const columns: readonly Column<Version>[] = [
    {
      id: 'name',
      label: 'Versión',
      cell: (row) => (
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{row.name}</span>
          {row.key === 'current' && <Badge tone="brand">Aplicada ahora</Badge>}
        </span>
      ),
    },
    { id: 'note', label: 'Qué es', cell: (row) => row.note },
    { id: 'at', label: 'Fecha', cell: (row) => (row.at ? dateOf(row.at) : <span className="text-ink-soft">—</span>) },
    { id: 'changes', label: 'Cambios propios', cell: (row) => countChanges(row.xml) },
    {
      id: 'actions',
      label: 'Acciones',
      cell: (row) =>
        row.key === 'current' || row.xml === current ? (
          <span className="text-ink-soft">{row.key === 'current' ? '—' : 'Igual a la actual'}</span>
        ) : (
          <Button variant="secondary" aria-label={`Comparar la versión ${row.name.toLowerCase()}`} onClick={() => setComparing(row)}>
            Comparar
          </Button>
        ),
    },
  ]

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="text-sm text-ink-soft">
        La vista tiene tres versiones: la original, la anterior (lo que había antes del último cambio) y la actual. Compare una con la actual y, si lo
        prefiere, vuelva a ella: la vista original de los módulos nunca se toca.
      </p>
      <p role="status" className="min-h-5 text-sm font-semibold">
        {done}
      </p>
      {problems.length > 0 && (
        <Alert tone="danger" title="No se pudo volver a esa versión">
          <ul className="list-disc pl-5">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </Alert>
      )}
      <DataTable dense caption="Versiones de la vista" columns={columns} rows={rows} rowKey={(row) => row.key} />
      {comparing && (
        <ViewDiffDialog
          title={`Versión ${comparing.name.toLowerCase()}`}
          lead={
            <>
              «{comparing.note}» Así cambiaría el texto de los cambios de esta vista si vuelve a esta versión: en rojo, lo que hoy está aplicado y
              dejaría de estarlo; en verde, lo que volvería.
            </>
          }
          before={current}
          after={comparing.xml}
          confirmLabel="Volver a esta versión"
          onConfirm={() => restore(comparing)}
          onClose={() => setComparing(null)}
        />
      )}
    </div>
  )
}
