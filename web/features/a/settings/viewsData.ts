import { CUSTOM_MODULE } from '@mentorapredict/core/orm/viewEdit'
import type { ViewRegistry } from '@mentorapredict/core/orm/viewRegistry'
import type { View, ViewExtension, ViewOp } from '@mentorapredict/core/orm/views'

/** One view of the application and what has been done to it. */
export interface ViewRow {
  id: string
  kind: string
  model: string
  /** The modules that changed it (not the person), in the order that their changes apply. */
  modules: string[]
  /** The changes that a person made from the application. */
  custom: number
  /** How many changes did not apply because what they point to is not in the view. */
  skipped: number
}

export const KIND_TEXTS: Readonly<Record<View['type'], string>> = { form: 'Formulario', list: 'Lista' }

/** The views of the registry, each with the modules that changed it, the changes of the person and the changes that were left out. */
export function viewRows(registry: ViewRegistry): ViewRow[] {
  return registry.ids().flatMap((id) => {
    const base = registry.base(id)
    if (!base) return []
    const resolved = base.type === 'form' ? registry.form(id) : registry.list(id)
    const changes = registry.extensionsOf(id)
    return [
      {
        id,
        kind: KIND_TEXTS[base.type],
        model: base.model,
        modules: [...new Set(changes.filter((change) => change.module !== CUSTOM_MODULE).map((change) => change.module))],
        custom: changes.filter((change) => change.module === CUSTOM_MODULE).length,
        skipped: resolved?.skipped.length ?? 0,
      },
    ]
  })
}

const opText = (op: ViewOp) => `${op.op} «${op.target}»`

/** The operations of a change in one line, such as `remove «surname», modify «email»`. */
export const opsText = (ops: readonly ViewOp[]) => ops.map(opText).join(', ') || 'Sin operaciones'

/** What a change does, in a line: its name or, without one, its operations. */
export const changeText = (change: Pick<ViewExtension, 'name' | 'ops'>) => change.name?.trim() || opsText(change.ops)

/** Why a change did not apply, in words for the person (the registry says it in English, for developers). */
export function reasonText(reason: string): string {
  const missing = /^there is nothing with the id "(.*)"$/.exec(reason)
  if (missing) return `No hay ningún elemento con el id «${missing[1]}».`
  const area = /^there is no area, tab or list called "(.*)"$/.exec(reason)
  if (area) return `No hay un área, pestaña o lista llamada «${area[1]}».`
  return reason
}
