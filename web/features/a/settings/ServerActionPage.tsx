import { EMPTY_DRAFT, type ActionDraft, type ActionProblems, type ServerAction } from '@mentorapredict/core/orm/serverActions'
import { Copy, Trash2 } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { PageActions } from '@/app/PageActions'
import { useDetailCrumb } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Input } from '@/components/atoms/Input'
import { Select } from '@/components/atoms/Select'
import { ActionsMenu, type ActionItem } from '@/components/molecules/ActionsMenu'
import { Alert } from '@/components/molecules/Alert'
import { DevelopmentNotice } from '@/components/molecules/DevelopmentNotice'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { Field } from '@/components/molecules/Field'
import { SaveButtons } from '@/components/molecules/SaveButtons'
import { TextareaField } from '@/components/molecules/TextareaField'
import { TextField } from '@/components/molecules/TextField'
import { useToast } from '@/components/molecules/Toast'
import { RecordSheet, RecordValue } from '@/components/templates/RecordSheet'
import { usePageTitle } from '@/pages/usePageTitle'
import { registeredModels } from '@/views/registries'
import { serverActions } from '@/views/serverActions'
import { ACTIONS_PATH } from './actionsPath'

const toDraft = (action: ServerAction | undefined): ActionDraft =>
  action
    ? {
        name: action.name,
        model: action.model,
        code: action.code,
        permission: action.permission,
        help: action.help,
        active: action.active,
      }
    : EMPTY_DRAFT

const codeStyle = 'min-h-72 w-full rounded-control border border-control bg-sheet px-3 py-2 font-mono text-sm text-ink read-only:bg-canvas'

function ActionForm({ action }: { action: ServerAction | undefined }) {
  const navigate = useNavigate()
  const toast = useToast()
  const formId = useId()

  const system = action?.source === 'system'
  const [saved, setSaved] = useState(() => toDraft(action))
  const [draft, setDraft] = useState(saved)
  const [problems, setProblems] = useState<ActionProblems>({})
  const [deleting, setDeleting] = useState(false)

  // A new action always has something to save: it does not exist until it is.
  const dirty = !system && (!action || JSON.stringify(draft) !== JSON.stringify(saved))
  const set =
    <K extends keyof ActionDraft>(field: K) =>
    (value: ActionDraft[K]) => {
      setDraft((current) => ({ ...current, [field]: value }))
      setProblems((current) => {
        const next = { ...current }
        delete next[field as keyof ActionProblems]
        return next
      })
    }
  const text = (field: 'name' | 'code' | 'permission' | 'help') => (event: { target: { value: string } }) => set(field)(event.target.value)

  // Saving checks the code first: a draft that does not pass is not saved, and the mistakes are shown.
  const save = (event?: FormEvent) => {
    event?.preventDefault()
    if (system) return
    const result = action ? serverActions.update(action.id, draft) : serverActions.create(draft)
    if (!result.ok) {
      setProblems(result.problems)
      return
    }
    setProblems({})
    setSaved(toDraft(result.action))
    setDraft(toDraft(result.action))
    toast({ message: 'Acción guardada' })
    if (!action) navigate(`${ACTIONS_PATH}/${encodeURIComponent(result.action.id)}`, { replace: true })
  }

  const discard = () => {
    // A new action that is dropped has nothing to go back to: the list is.
    if (!action) {
      navigate(ACTIONS_PATH)
      return
    }
    setDraft(saved)
    setProblems({})
  }

  const duplicate = () => {
    if (!action) return
    const copy = serverActions.duplicate(action.id)
    if (copy) {
      toast({ message: 'Se hizo una copia de la acción' })
      navigate(`${ACTIONS_PATH}/${encodeURIComponent(copy.id)}`)
    }
  }

  const models = registeredModels()
  const items: ActionItem[] = action
    ? [
        { id: 'duplicate', label: 'Duplicar', icon: Copy, onSelect: duplicate },
        ...(system ? [] : [{ id: 'delete', label: 'Eliminar', icon: Trash2, danger: true, onSelect: () => setDeleting(true) }]),
      ]
    : []

  return (
    <>
      <PageActions>
        <SaveButtons dirty={dirty} onDiscard={discard} form={formId} />
        {items.length > 0 && <ActionsMenu items={items} />}
      </PageActions>

      <DevelopmentNotice>
        Todavía no hay un servicio que ejecute este código: se guarda solo en este navegador y no se ejecuta en ninguna parte. Los nombres que usa el ejemplo
        (<code>services</code>, <code>record</code>) son una propuesta.
      </DevelopmentNotice>

      {deleting && action && (
        <Alert tone="warning" title="¿Eliminar la acción?">
          <p>Se borrará «{action.name}». Las pantallas y los servicios no se tocan; solo desaparece esta acción de la lista.</p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="danger"
              onClick={() => {
                serverActions.remove(action.id)
                toast({ message: 'Acción eliminada' })
                navigate(ACTIONS_PATH)
              }}
            >
              Sí, eliminar
            </Button>
            <Button variant="secondary" onClick={() => setDeleting(false)}>
              Cancelar
            </Button>
          </div>
        </Alert>
      )}

      <form id={formId} noValidate onSubmit={save}>
        <RecordSheet
          title={action ? action.name : 'Nueva acción de servidor'}
          lead="Código Java que el servidor ejecuta para llamar a funciones de otros servicios."
          tabsLabel="Ajustes de la acción"
          fields={
            <>
              <Field label="Nombre de acción" htmlFor="action-name">
                <RecordValue>
                  <Input
                    id="action-name"
                    value={draft.name}
                    onChange={text('name')}
                    readOnly={system}
                    maxLength={120}
                    required={!system}
                    {...(problems.name ? { 'aria-invalid': true, 'aria-describedby': 'action-name-error' } : {})}
                  />
                  {problems.name && (
                    <p id="action-name-error" className="w-full text-sm font-semibold text-danger">
                      {problems.name}
                    </p>
                  )}
                </RecordValue>
              </Field>
              <Field label="Modelo" htmlFor="action-model">
                <RecordValue>
                  <Select
                    id="action-model"
                    value={draft.model}
                    onChange={(event) => set('model')(event.target.value)}
                    disabled={system}
                    className="w-full max-w-72"
                  >
                    <option value="">Ninguno</option>
                    {draft.model && !models.some((model) => model.name === draft.model) && <option value={draft.model}>{draft.model}</option>}
                    {models.map((model) => (
                      <option key={model.name} value={model.name}>
                        {model.name}
                      </option>
                    ))}
                  </Select>
                </RecordValue>
              </Field>
              <Field label="Acción a realizar">
                <RecordValue>Ejecutar código Java</RecordValue>
              </Field>
            </>
          }
          secondary={
            <>
              <Field label="Origen">
                <RecordValue>{system ? <Badge>Del sistema</Badge> : <Badge tone="brand">Personalizada</Badge>}</RecordValue>
              </Field>
              <Field label="Activa" htmlFor="action-active">
                <RecordValue>
                  <input
                    id="action-active"
                    type="checkbox"
                    checked={draft.active}
                    disabled={system}
                    onChange={(event) => set('active')(event.target.checked)}
                    className="size-5 accent-brand"
                  />
                </RecordValue>
              </Field>
            </>
          }
          notice={
            system ? (
              <Alert tone="info" title="Esta acción es del sistema">
                <p>Sale de un modelo y no se puede cambiar. Use «Duplicar» en el menú «Acciones» para hacer una propia y cambiar su código.</p>
              </Alert>
            ) : undefined
          }
          tabs={[
            {
              id: 'code',
              label: 'Código',
              content: (
                <div className="flex max-w-4xl flex-col gap-4 p-6">
                  <TextareaField
                    label="Código Java"
                    value={draft.code}
                    onChange={text('code')}
                    readOnly={system}
                    rows={16}
                    spellCheck={false}
                    className={codeStyle}
                    hint="Lo que escriba se revisa al guardar: comillas, comentarios y paréntesis deben cerrarse. El resto lo comprueba el compilador del servicio que lo ejecute."
                    {...(problems.code ? { error: problems.code } : {})}
                  />
                  <details className="rounded-control border border-line px-4 py-2">
                    <summary className="min-h-11 cursor-pointer py-2 font-semibold">Ejemplo y referencia</summary>
                    <div className="flex flex-col gap-3 py-2 text-sm">
                      <p>Así se llama a un método de otro servicio por gRPC y se devuelve su respuesta:</p>
                      <pre className="overflow-x-auto rounded-control bg-canvas p-3">{`var request = Map.<String, Object>of("id", record.get("id"));
return services.grpc("paquete.v1.MiServicio", "MiMetodo", request);`}</pre>
                      <p>
                        <code>record</code> es el registro sobre el que se actúa y <code>services</code> llama a otros servicios; el servicio y el método van
                        con su nombre completo. Son nombres propuestos: cuando exista el servicio que ejecuta el código se confirmarán.
                      </p>
                    </div>
                  </details>
                </div>
              ),
            },
            {
              id: 'security',
              label: 'Seguridad',
              content: (
                <div className="flex max-w-3xl flex-col gap-4 p-6">
                  <TextField
                    label="Permiso necesario"
                    value={draft.permission}
                    onChange={text('permission')}
                    readOnly={system}
                    placeholder="identity.user.write"
                    hint="El código del permiso que se pide para usar la acción. Vacío: cualquier persona que pueda abrir esta página. Por ahora solo se guarda: lo exige el servidor cuando atienda la acción."
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
              ),
            },
            {
              id: 'help',
              label: 'Ayuda',
              content: (
                <div className="flex max-w-3xl flex-col gap-4 p-6">
                  <TextareaField
                    label="Para qué sirve"
                    value={draft.help}
                    onChange={text('help')}
                    readOnly={system}
                    rows={5}
                    hint="Una explicación para quien vaya a usar la acción."
                  />
                </div>
              ),
            },
          ]}
        />
      </form>
    </>
  )
}

/** One server action, on the base sheet: its name, model and what it does, and in tabs its Java code, the security and the help. */
export default function ServerActionPage({ creating = false }: { creating?: boolean }) {
  const { actionId = '' } = useParams()
  const action = creating ? undefined : serverActions.get(actionId)
  usePageTitle(creating ? 'Nueva acción' : (action?.name ?? 'Acción de servidor'))
  useDetailCrumb(creating ? 'Nueva acción' : action?.name)

  if (!creating && !action) {
    return (
      <>
        <FailureNotice failure="not-found" title="Acción no encontrada" body="No hay una acción de servidor con ese identificador." />
        <Link to={ACTIONS_PATH} className="text-brand underline">
          Volver a las acciones
        </Link>
      </>
    )
  }
  return <ActionForm key={action?.id ?? 'new'} action={action} />
}
