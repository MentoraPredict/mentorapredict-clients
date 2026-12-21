import type { ModelDef } from '@mentorapredict/core/orm/model'
import { sampleRecord, widgetNames } from '@mentorapredict/core/orm/viewEdit'
import type { View } from '@mentorapredict/core/orm/views'
import { FieldGroup } from '@/components/molecules/Field'
import { optionText } from '@/components/molecules/FieldWidget'
import { FormFields, viewTabs, type Slot, type ViewContext } from '@/components/organisms/FormFields'
import { styleClass } from '@/views/styleClasses'

function Piece({ name }: { name: string }) {
  return (
    <p className="rounded-control border border-dashed border-control p-3 text-ink-soft">
      Aquí va la pieza <code>{name}</code>, con sus datos reales.
    </p>
  )
}

function FormPreview({ view, fields }: { view: Extract<View, { type: 'form' }>; fields: ModelDef['fields'] }) {
  // The pieces that a module draws have logic and data of their own: here each one is a marked place.
  const slots: Record<string, Slot> = Object.fromEntries(widgetNames(view).map((name): [string, Slot] => [name, () => <Piece name={name} />]))
  const ctx: ViewContext = { fields, record: sampleRecord(fields), idPrefix: 'preview', slots }
  const tabs = viewTabs(view.areas.tabs, ctx)

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {view.areas.intro.length > 0 && (
        <FieldGroup>
          <FormFields nodes={view.areas.intro} {...ctx} />
        </FieldGroup>
      )}
      <div className="grid gap-x-12 rounded-card border border-line p-6 lg:grid-cols-2">
        <FieldGroup>
          <FormFields nodes={view.areas.left} {...ctx} />
        </FieldGroup>
        <FieldGroup>
          <FormFields nodes={view.areas.right} {...ctx} />
        </FieldGroup>
      </div>
      {tabs.map((tab) => (
        <section key={tab.id} aria-label={`Pestaña ${tab.label}`} className="min-w-0 rounded-card border border-line">
          <h3 className="border-b border-line bg-canvas/60 px-4 py-2 font-semibold">{tab.label}</h3>
          <div className="flex flex-col gap-4 p-4">{tab.content}</div>
        </section>
      ))}
    </div>
  )
}

function ListPreview({ view, fields }: { view: Extract<View, { type: 'list' }>; fields: ModelDef['fields'] }) {
  const columns = view.columns.filter((column) => !column.invisible)
  const rows = [1, 2, 3].map((n) => sampleRecord(fields, n))
  return (
    <div className="max-w-full overflow-x-auto rounded-card border border-line">
      <table className="w-full min-w-max text-left">
        <caption className="sr-only">Vista previa de la lista</caption>
        <thead>
          <tr className="border-b border-line bg-canvas/60 text-sm">
            {columns.map((column) => (
              <th key={column.id} scope="col" className="px-4 py-2 font-semibold">
                {column.label ?? fields[column.field]?.label ?? column.field}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-b border-line last:border-b-0">
              {columns.map((column) => (
                <td key={column.id} className={`px-4 py-2 ${styleClass(column.class)}`.trim()}>
                  {optionText(fields[column.field], row[column.field])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** The view as it is drawn now, with invented data, so that a change is seen before opening the screen. Hidden elements are not drawn. */
export function ViewPreview({ view, fields }: { view: View; fields: ModelDef['fields'] }) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="text-sm text-ink-soft">Así se dibuja con datos inventados. Lo que está oculto no aparece.</p>
      {view.type === 'form' ? <FormPreview view={view} fields={fields} /> : <ListPreview view={view} fields={fields} />}
    </div>
  )
}
