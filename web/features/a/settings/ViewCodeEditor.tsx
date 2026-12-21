import { outline } from '@mentorapredict/core/orm/viewEdit'
import { STYLE_TOKENS } from '@mentorapredict/core/orm/viewStyles'
import type { View } from '@mentorapredict/core/orm/views'
import { TextareaField } from '@/components/molecules/TextareaField'

function exampleOf(view: View): string {
  const first = outline(view, (name) => name).find((row) => row.kind === 'field' || row.kind === 'column')?.id ?? 'id'
  if (view.type === 'list') {
    return [
      `<view id="${view.id}">`,
      '  <change name="Resaltar la primera columna">',
      `    <modify target="${first}" class="bold"/>`,
      '  </change>',
      '</view>',
    ].join('\n')
  }
  return [
    `<view id="${view.id}">`,
    '  <change name="Resaltar un campo y ocultar otro">',
    `    <modify target="${first}" class="bold danger"/>`,
    '    <modify target="otro-campo" invisible="true"/>',
    '  </change>',
    '  <change name="Un campo más a la izquierda">',
    '    <append target="left">',
    '      <field id="mi-campo" name="email" label="Correo" class="muted"/>',
    '    </append>',
    '  </change>',
    '</view>',
  ].join('\n')
}

interface CodeProps {
  /** The view as its module defined it: the example and the reference are of its kind. */
  view: View
  /** The XML of the draft. */
  text: string
  onChange: (text: string) => void
  /** Whether the text is what is saved now, for the hint under the box. */
  saved: boolean
}

/**
 * The changes of a view as XML, to edit by hand, the way the `arch` of an inherited view is written in Odoo:
 * each operation points at an element by its id, and the styles are names (`class="bold danger"`). The text is
 * the draft of the whole editor: the structure writes in it too. Saving, and checking it, is done by the editor.
 */
export function ViewCodeEditor({ view, text, onChange, saved }: CodeProps) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <TextareaField
        label="Cambios de esta vista (XML)"
        value={text}
        onChange={(event) => onChange(event.target.value)}
        spellCheck={false}
        rows={14}
        className="min-h-28 w-full rounded-control border border-control bg-sheet px-3 py-2 font-mono text-sm text-ink"
        hint={saved ? 'Es lo que está aplicado ahora.' : 'Tiene cambios sin guardar.'}
      />
      <details className="rounded-control border border-line px-4 py-2">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">Ejemplo y referencia</summary>
        <div className="flex flex-col gap-3 py-2 text-sm">
          <pre className="overflow-x-auto rounded-control bg-canvas p-3">{exampleOf(view)}</pre>
          <p>
            <strong>Operaciones:</strong> <code>before</code>, <code>after</code> y <code>replace</code> actúan junto a un elemento;{' '}
            <code>append</code> y <code>prepend</code> agregan al final o al principio de un área (<code>left</code>, <code>right</code>, <code>intro</code>,{' '}
            <code>tabs</code>), de una pestaña (su id) o de <code>columns</code>; <code>remove</code> quita; <code>modify</code> cambia atributos
            como <code>label</code>, <code>invisible</code>, <code>readonly</code> o <code>class</code>.
          </p>
          <p>
            <strong>Elementos:</strong> {view.type === 'form' ? <><code>field</code>, <code>widget</code> y <code>tab</code></> : <code>column</code>}. Todos
            llevan un <code>id</code>.
          </p>
          <p>
            <strong>Estilos</strong> (atributo <code>class</code>, separados por espacios): {STYLE_TOKENS.map((name) => (
              <code key={name} className="mr-2">
                {name}
              </code>
            ))}
          </p>
        </div>
      </details>
    </div>
  )
}
