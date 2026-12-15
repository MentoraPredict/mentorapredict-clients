import type { ModelDef } from '@mentorapredict/core/orm/model'
import type { Edit } from '@mentorapredict/core/orm/viewEdit'
import { draftOf } from '@mentorapredict/core/orm/viewDraft'
import { changesToXml } from '@mentorapredict/core/orm/viewXml'
import type { View, ViewExtension } from '@mentorapredict/core/orm/views'
import { Eye } from 'lucide-react'
import { useState } from 'react'
import { SaveActions } from '@/app/SaveActions'
import { Alert } from '@/components/molecules/Alert'
import { Button } from '@/components/atoms/Button'
import { customizations } from '@/views/ViewsContext'
import { ViewCodeEditor } from './ViewCodeEditor'
import { ViewDiffDialog } from './ViewDiffDialog'
import { ViewOutline } from './ViewOutline'
import { ViewPreview } from './ViewPreview'
import { opsText, reasonText } from './viewsData'

interface WorkbenchProps {
  /** The view as its module defined it. */
  base: View
  fields: ModelDef['fields']
  /** The changes that modules made to it, in the order that they apply. */
  others: readonly ViewExtension[]
  /** The changes of the person that are saved now. */
  own: readonly ViewExtension[]
  /** The view as it is drawn now, saved changes included: what the preview shows while the draft has mistakes. */
  current: View
}

/**
 * The whole editor of a view in one place, as the form of a view in Odoo has its `arch`: the structure (a simple
 * list to move, hide, rename, style or remove each element) and the XML are two ways to write the same changes,
 * and "Vista previa" swaps them for the drawing of the view. Everything that is changed is a **draft**: nothing
 * reaches the screens until "Guardar", which first checks that the text compiles and that each change points at
 * something that the view has, and then shows what changes. "Descartar" throws the draft away.
 */
export function ViewWorkbench({ base, fields, others, own, current }: WorkbenchProps) {
  const saved = changesToXml(base.id, own)
  const [text, setText] = useState(saved)
  // When the changes are saved from here, restored from the history or reset, the text shows what is applied now.
  const [seen, setSeen] = useState(saved)
  if (seen !== saved) {
    setSeen(saved)
    setText(saved)
  }
  const [previewing, setPreviewing] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [notice, setNotice] = useState('')
  const [applied, setApplied] = useState<number | null>(null)
  const [pending, setPending] = useState<{ changes: Edit[]; xml: string } | null>(null)
  const dirty = text !== saved
  const draft = draftOf(base, others, text)

  const write = (next: string) => {
    setText(next)
    setErrors([])
    setApplied(null)
  }

  const addChange = (edit: Edit) => {
    if (!draft.ok) return
    write(changesToXml(base.id, [...draft.changes, edit]))
    setNotice(`Cambio agregado: ${edit.name}. Pulse «Guardar» para aplicarlo o «Descartar» para quitarlo.`)
  }

  const review = () => {
    setApplied(null)
    setNotice('')
    if (!draft.ok) {
      setErrors(draft.errors)
      return
    }
    // A change that points at nothing would be saved and then ignored: it is a mistake to fix, not to keep.
    if (draft.skipped.length > 0) {
      setErrors(draft.skipped.map((item) => `${opsText([item.op])}: ${reasonText(item.reason)}`))
      return
    }
    setErrors([])
    const next = changesToXml(base.id, draft.changes)
    if (next === saved) {
      setText(saved)
      setNotice('Lo que escribió equivale a lo que ya está aplicado: no hay nada que cambiar.')
      return
    }
    setPending({ changes: draft.changes, xml: next })
  }

  const apply = () => {
    if (!pending) return
    customizations.replaceView(base.id, pending.changes)
    setApplied(pending.changes.length)
    setNotice('')
    setPending(null)
  }

  const discard = () => {
    setText(saved)
    setErrors([])
    setNotice('')
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SaveActions dirty={dirty} onSave={review} onDiscard={discard} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-3xl text-sm text-ink-soft">
          Cambie las partes de la vista con la lista, o escriba los cambios en XML: son lo mismo. Nada se aplica hasta pulsar «Guardar», que antes
          revisa el texto y muestra qué cambia.
        </p>
        <Button type="button" variant={previewing ? 'primary' : 'secondary'} aria-pressed={previewing} onClick={() => setPreviewing((on) => !on)}>
          <Eye className="size-4" aria-hidden="true" />
          Vista previa
        </Button>
      </div>

      <div role="status" className="min-h-5 text-sm font-semibold">
        {notice}
      </div>
      {applied !== null && (
        <Alert tone="success" title={applied === 1 ? 'Se aplicó 1 cambio' : `Se aplicaron ${applied} cambios`}>
          <p>Las pantallas que usan esta vista ya la dibujan así.</p>
        </Alert>
      )}
      {errors.length > 0 && (
        <Alert tone="danger" title="No se guardó nada: corrija esto primero">
          <ul className="list-disc pl-5">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </Alert>
      )}

      {previewing ? (
        <section aria-label="Vista previa de la vista" className="flex min-w-0 flex-col gap-3">
          {draft.ok ? (
            <p className="text-sm text-ink-soft">Así se vería con los cambios de arriba, con datos inventados. Pulse «Vista previa» otra vez para seguir editando.</p>
          ) : (
            <Alert tone="warning" title="El XML tiene errores">
              <p>Se muestra la última versión guardada. Vuelva a editar y corrija el texto para ver los cambios.</p>
            </Alert>
          )}
          <ViewPreview view={draft.ok ? draft.view : current} fields={fields} />
        </section>
      ) : (
        <div className="grid min-w-0 gap-6 lg:grid-cols-2">
          <section aria-labelledby="structure-title" className="flex min-w-0 flex-col gap-3">
            <h3 id="structure-title" className="text-lg font-bold">
              Elementos
            </h3>
            {draft.ok ? (
              <ViewOutline view={draft.view} fields={fields} onEdit={addChange} />
            ) : (
              <Alert tone="info" title="La lista no está disponible">
                <p>El XML tiene errores. Corríjalo, o pulse «Descartar», para volver a usar la lista.</p>
              </Alert>
            )}
          </section>
          <section aria-labelledby="code-title" className="flex min-w-0 flex-col gap-3">
            <h3 id="code-title" className="text-lg font-bold">
              Código
            </h3>
            <ViewCodeEditor view={base} text={text} onChange={write} saved={!dirty} />
          </section>
        </div>
      )}

      {pending && (
        <ViewDiffDialog
          title="Revise los cambios antes de guardar"
          lead="Así cambia el texto de los cambios de esta vista. En rojo, lo que está aplicado ahora y se quita; en verde, lo que se agrega. Si algo no es lo que esperaba, cancele y siga editando."
          before={saved}
          after={pending.xml}
          confirmLabel="Guardar los cambios"
          onConfirm={apply}
          onClose={() => setPending(null)}
        />
      )}
    </div>
  )
}
