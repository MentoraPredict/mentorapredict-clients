import { CUSTOM_MODULE } from '@mentorapredict/core/orm/viewEdit'
import { Link } from 'react-router'
import { Field } from '@/components/molecules/Field'
import { useViewRegistry } from '@/views/ViewsContext'

const KINDS = { form: 'Formulario', list: 'Lista' } as const

const mono = (text: string) => <span className="font-mono text-sm break-all">{text}</span>

/**
 * What debug mode says about the view that draws a screen, as "Edit View" of Odoo does: which view it is, which
 * modules change it, how many changes a person made, and a link to edit it. They are `Field`s, to go inside the
 * `FieldGroup` of the metadata of a record.
 */
export function ViewMetadata({ viewId }: { viewId: string }) {
  const { registry } = useViewRegistry()
  const base = registry.base(viewId)
  const changes = registry.extensionsOf(viewId)
  const modules = [...new Set(changes.filter((change) => change.module !== CUSTOM_MODULE).map((change) => change.module))]
  const own = changes.filter((change) => change.module === CUSTOM_MODULE)
  const off = own.filter((change) => change.active === false).length

  return (
    <>
      <Field label="Vista">
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {mono(viewId)}
          {base && (
            <Link to={`/settings/views/${encodeURIComponent(viewId)}`} className="text-sm text-brand underline">
              Editar la vista
            </Link>
          )}
        </span>
      </Field>
      {base ? (
        <>
          <Field label="Tipo de vista">{KINDS[base.type]}</Field>
          <Field label="Modelo de la vista">{mono(base.model)}</Field>
          <Field label="Módulos" empty="Ninguno cambia esta vista">
            {modules.length > 0 ? mono(modules.join(', ')) : undefined}
          </Field>
          <Field label="Cambios propios" empty="Ninguno">
            {own.length > 0 ? `${own.length}${off > 0 ? ` (${off} desactivado${off === 1 ? '' : 's'})` : ''}` : undefined}
          </Field>
        </>
      ) : (
        <Field label="Tipo de vista" empty="La vista no está registrada" />
      )}
    </>
  )
}
