import type { ModelDef } from '@mentorapredict/core/orm/model'
import { CUSTOM_MODULE } from '@mentorapredict/core/orm/viewEdit'
import { changesToXml } from '@mentorapredict/core/orm/viewXml'
import type { View } from '@mentorapredict/core/orm/views'
import { RotateCcw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { PageActions } from '@/app/PageActions'
import { useDetailCrumb } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { ActionsMenu } from '@/components/molecules/ActionsMenu'
import { Alert } from '@/components/molecules/Alert'
import { DevelopmentNotice } from '@/components/molecules/DevelopmentNotice'
import { Field } from '@/components/molecules/Field'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { RecordSheet, RecordValue } from '@/components/templates/RecordSheet'
import { usePageTitle } from '@/pages/usePageTitle'
import { registeredModels } from '@/views/registries'
import { customizations, useViewRegistry } from '@/views/ViewsContext'
import { ViewHistory } from './ViewHistory'
import { ViewInheritance } from './ViewInheritance'
import { ViewWorkbench } from './ViewWorkbench'
import { KIND_TEXTS } from './viewsData'

const mono = (text: string) => <span className="font-mono break-all">{text}</span>

function ViewSheet({ base }: { base: View }) {
  const { registry, version } = useViewRegistry()
  const [resetting, setResetting] = useState(false)
  // `version` changes with every change of the registry, so what is drawn is read again.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `version` is what tells that the registry changed.
  const resolved = useMemo(() => (base.type === 'form' ? registry.form(base.id) : registry.list(base.id)), [registry, base, version])
  const changes = registry.extensionsOf(base.id)
  const own = changes.filter((change) => change.module === CUSTOM_MODULE)
  const others = changes.filter((change) => change.module !== CUSTOM_MODULE)
  const siblings = registry.ids().flatMap((id) => {
    const view = registry.base(id)
    return view && view.model === base.model && view.id !== base.id ? [view] : []
  })
  const modules = [...new Set(others.map((change) => change.module))]
  const model = registeredModels().find((candidate) => candidate.name === base.model)
  const fields: ModelDef['fields'] = model?.fields ?? {}
  if (!resolved) return null

  return (
    <>
      <PageActions>
        <ActionsMenu
          items={[
            {
              id: 'reset',
              label: 'Restablecer vista',
              icon: RotateCcw,
              danger: true,
              ...(own.length > 0 ? { onSelect: () => setResetting(true) } : { unavailable: 'Esta vista no tiene cambios propios.' }),
            },
          ]}
        />
      </PageActions>

      {resetting && (
        <Alert tone="warning" title="¿Restablecer la vista?">
          <p>
            Se {own.length === 1 ? 'borrará 1 cambio propio' : `borrarán ${own.length} cambios propios`} y la vista quedará como la dejaron los módulos. Podrá volver a lo anterior desde «Historial».
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="danger"
              onClick={() => {
                customizations.reset(base.id)
                setResetting(false)
              }}
            >
              Sí, restablecer
            </Button>
            <Button variant="secondary" onClick={() => setResetting(false)}>
              Cancelar
            </Button>
          </div>
        </Alert>
      )}

      <DevelopmentNotice>Las vistas todavía no están conectadas a un servicio: lo que cambie se guarda solo en este navegador.</DevelopmentNotice>

      <RecordSheet
        title={`${KIND_TEXTS[base.type]} «${base.title}»`}
        lead="Cambie lo que muestra una pantalla sin tocar su código. Las vistas heredadas guardan sus cambios aparte."
        fields={
          <>
            <Field label="Nombre de la vista">
              <RecordValue>{mono(base.id)}</RecordValue>
            </Field>
            <Field label="Tipo de vista">{KIND_TEXTS[base.type]}</Field>
            <Field label="Modelo">
              <RecordValue>{mono(base.model)}</RecordValue>
            </Field>
            <Field label="Secuencia">
              <RecordValue>1</RecordValue>
            </Field>
            <Field label="Activo">
              <RecordValue>
                <Badge tone="brand">Sí</Badge>
              </RecordValue>
            </Field>
          </>
        }
        secondary={
          <>
            <Field label="Modo de herencia">
              <RecordValue>Vista base</RecordValue>
            </Field>
            <Field label="Cambiada por módulos">
              <RecordValue>{modules.length > 0 ? modules.join(', ') : <span className="text-ink-soft">Ninguno</span>}</RecordValue>
            </Field>
            <Field label="Cambios propios">
              <RecordValue>{own.length}</RecordValue>
            </Field>
          </>
        }
        notice={
          <Alert tone="info" title="No se recomienda editar la estructura de la vista base">
            <p>
              Las próximas actualizaciones de los módulos sobrescribirían esos cambios. Por eso lo que usted cambie se guarda aparte, como vistas heredadas, y se puede revisar en «Historial» y volver atrás.
            </p>
          </Alert>
        }
        tabsLabel="Ajustes de la vista"
        tabs={[
          {
            id: 'structure',
            label: 'Estructura',
            content: <ViewWorkbench base={base} fields={fields} others={others} own={own} current={resolved.view} />,
          },
          { id: 'inherited', label: 'Vistas heredadas', content: <ViewInheritance base={base} changes={changes} siblings={siblings} skipped={resolved.skipped} /> },
          { id: 'history', label: 'Historial', content: <ViewHistory viewId={base.id} current={changesToXml(base.id, own)} /> },
        ]}
      />
    </>
  )
}

/** One view of the application, on the base sheet: its structure, the changes made to it, the same changes as text and a preview. */
export default function ViewEditorPage() {
  const { viewId = '' } = useParams()
  const { registry } = useViewRegistry()
  const base = registry.base(viewId)
  usePageTitle(base ? base.title : 'Vista')
  useDetailCrumb(base?.id)

  if (!base) {
    return (
      <>
        <FailureNotice failure="not-found" title="Vista no encontrada" body="Ningún módulo definió una vista con ese identificador." />
        <Link to="/settings/views" className="text-brand underline">
          Volver a las vistas
        </Link>
      </>
    )
  }
  return <ViewSheet key={base.id} base={base} />
}
