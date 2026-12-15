import { CUSTOM_MODULE } from '@mentorapredict/core/orm/viewEdit'
import type { SkippedOp, View, ViewExtension } from '@mentorapredict/core/orm/views'
import { Link } from 'react-router'
import { Badge } from '@/components/atoms/Badge'
import { Alert } from '@/components/molecules/Alert'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { KIND_TEXTS, opsText, reasonText } from './viewsData'

/** One view that inherits from the base one: everything that one module (or the person) changed in it. */
interface Inherited {
  /** The name that the inherited view would have, as `<view>.<module>`. */
  id: string
  module: string
  /** Lower numbers go first. */
  sequence: number
  changes: number
  active: boolean
}

const BASE_SEQUENCE = 100

/** The inherited views of a view: its changes, one row for each module that made some, in the order that they apply. */
function inheritedOf(viewId: string, changes: readonly ViewExtension[]): Inherited[] {
  const rows: Inherited[] = []
  for (const change of changes) {
    const known = rows.find((row) => row.module === change.module)
    if (known) {
      known.changes += 1
      known.active = known.active || change.active !== false
    } else {
      rows.push({ id: `${viewId}.${change.module}`, module: change.module, sequence: change.priority ?? BASE_SEQUENCE, changes: 1, active: change.active !== false })
    }
  }
  return rows
}

const mono = (text: string) => <span className="font-mono text-sm break-all">{text}</span>

const COLUMNS: readonly Column<Inherited>[] = [
  { id: 'id', label: 'Vista heredada', cell: (row) => mono(row.id) },
  {
    id: 'module',
    label: 'Módulo',
    cell: (row) => (row.module === CUSTOM_MODULE ? <Badge tone="brand">Propio</Badge> : mono(row.module)),
  },
  { id: 'sequence', label: 'Secuencia', cell: (row) => row.sequence },
  { id: 'changes', label: 'Cambios', cell: (row) => row.changes },
  { id: 'active', label: 'Estado', cell: (row) => (row.active ? 'Activa' : 'Desactivada') },
]

interface InheritanceProps {
  base: View
  /** Every change to the view, in the order that they apply: the ones of the modules and the ones of the person. */
  changes: readonly ViewExtension[]
  /** The other views of the same model. */
  siblings: readonly View[]
  /** What did not apply, from the view as it is drawn now. */
  skipped: readonly SkippedOp[]
}

/**
 * The views that depend on this one, as the tab "Vistas heredadas" of a view in Odoo: each module that changes
 * it is a view that inherits from it, applied on top in this order. It says who uses the view; to see or undo
 * what was done to it, the tab "Historial" has the versions.
 */
export function ViewInheritance({ base, changes, siblings, skipped }: InheritanceProps) {
  const rows = inheritedOf(base.id, changes)
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <section aria-labelledby="inherited-title" className="flex min-w-0 flex-col gap-3">
        <h3 id="inherited-title" className="text-lg font-bold">
          Vistas que heredan de esta
        </h3>
        <p className="text-sm text-ink-soft">
          Se aplican de arriba abajo sobre la vista original; la última tiene la última palabra. «Propio» son los cambios hechos desde la aplicación.
        </p>
        <DataTable
          dense
          caption="Vistas heredadas"
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.id}
          emptyText="Ninguna vista hereda de esta."
          emptyHelp="Se ve como la dejó su módulo."
        />
      </section>

      <section aria-labelledby="siblings-title" className="flex min-w-0 flex-col gap-3">
        <h3 id="siblings-title" className="text-lg font-bold">
          Otras vistas del modelo
        </h3>
        {siblings.length === 0 ? (
          <p className="text-ink-soft">No hay otras vistas de este modelo.</p>
        ) : (
          <ul aria-label="Otras vistas del modelo" className="flex flex-col gap-2">
            {siblings.map((view) => (
              <li key={view.id} className="flex flex-wrap items-center gap-3">
                <Link to={`/settings/views/${encodeURIComponent(view.id)}`} className="font-mono text-sm text-brand underline">
                  {view.id}
                </Link>
                <span className="text-ink-soft">{KIND_TEXTS[view.type]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {skipped.length > 0 && (
        <Alert tone="warning" title="Hay cambios que no se aplicaron">
          <p>Apuntan a algo que la vista ya no tiene. Se omiten y la pantalla sigue funcionando.</p>
          <ul className="list-disc pl-5">
            {skipped.map((item, index) => (
              <li key={`${item.module}-${index}`}>
                <span className="font-semibold">{item.module === CUSTOM_MODULE ? 'Propio' : item.module}</span>: {opsText([item.op])}. {reasonText(item.reason)}
              </li>
            ))}
          </ul>
        </Alert>
      )}
    </div>
  )
}
