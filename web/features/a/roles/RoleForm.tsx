import { useId, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useApi } from '@/api/apiContext'
import { SaveActions } from '@/app/SaveActions'
import type { ApiResult } from '@/api/client'
import type { components } from '@/api/contract/identity'
import { Badge } from '@/components/atoms/Badge'
import { Input } from '@/components/atoms/Input'
import { Alert } from '@/components/molecules/Alert'
import { Field } from '@/components/molecules/Field'
import { RecordSheet, RecordValue } from '@/components/templates/RecordSheet'
import { createRole, updateRole, type Role } from '../identity/api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { PermissionEditor } from './PermissionEditor'

const unknownPermissions = (body: unknown) =>
  (body as Partial<components['schemas']['UnknownPermissionsResponse']> | null)?.unknownPermissions ?? []

function failureTexts(result: Extract<ApiResult<Role>, { ok: false }>, editing: boolean) {
  const kept = editing ? 'Los cambios no se guardaron.' : 'El rol no se creó.'
  switch (result.failure) {
    case 'conflict':
      return { title: 'Ya existe un rol con ese nombre', body: `${kept} Elija otro nombre.` }
    case 'unprocessable':
      return {
        title: 'Hay permisos que no están en el catálogo',
        body: `${kept} Permisos rechazados: ${unknownPermissions(result.body).join(', ') || 'sin detalle'}.`,
      }
    case 'unavailable':
      return {
        title: 'Servicio no disponible',
        body: editing
          ? 'No se confirmó el cambio del rol. Antes de reintentar, revise el rol.'
          : 'No se confirmó la creación del rol. Antes de reintentar, revise la lista de roles.',
      }
    default:
      return {}
  }
}

const EDIT_LEAD = 'El cambio alcanza a todas las personas que tienen este rol, desde su siguiente acción.'

interface RoleFormProps {
  catalogue: string[]
  onCreated: (role: Role) => void
  /** A role to start from, when the person duplicates one. Only the permissions of the catalogue are kept. */
  copy?: { name: string; permissions: readonly string[] } | undefined
  /** The custom role being edited. Without it, the form creates one. */
  role?: { id: string; name: string; permissions: readonly string[] }
  /** Leaves the edition without saving. */
  onCancel?: () => void
}

const LEAD =
  'Combine permisos del catálogo para crear un rol propio de su institución. El nombre puede tener hasta 80 caracteres y no distingue mayúsculas dentro de la institución.'

export function RoleForm({ catalogue, onCreated, copy, role, onCancel }: RoleFormProps) {
  const api = useApi()
  const nameId = useId()
  const formId = useId()
  const navigate = useNavigate()
  const [name, setName] = useState(role?.name ?? (copy ? `Copia de ${copy.name}`.slice(0, 80) : ''))
  const start = role ?? copy
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    new Set(start ? start.permissions.filter((code) => catalogue.includes(code)) : []),
  )
  const [errors, setErrors] = useState<{ name?: string; permissions?: string }>({})
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<ApiResult<Role> | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (sending) return
    const trimmed = name.trim()
    const next = {
      name: trimmed ? undefined : 'Escriba el nombre del rol.',
      permissions: selected.size > 0 ? undefined : 'Elija al menos un permiso.',
    }
    setErrors(next)
    if (next.name) return nameRef.current?.focus()
    if (next.permissions) return

    setSending(true)
    setResult(null)
    // Only codes of the catalogue can be sent, in the order of the catalogue.
    const body = { name: trimmed, permissions: catalogue.filter((c) => selected.has(c)) }
    const answer = role ? await updateRole(api, role.id, body) : await createRole(api, body)
    setSending(false)
    setResult(answer)
    if (answer.ok) {
      onCreated(answer.data)
      if (role) return
      setName('')
      setSelected(new Set())
    }
  }

  return (
    <form id={formId} noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
      {/* A new record always has something to save: "Guardar" and "Descartar" are in front of the breadcrumbs, as everywhere. */}
      <SaveActions dirty form={formId} sending={sending} onDiscard={onCancel ?? (() => void navigate('/settings/roles'))} />
      <RecordSheet
        title={role ? `Editar “${role.name}”` : 'Nuevo rol'}
        lead={role ? EDIT_LEAD : LEAD}
        fields={
          <Field label="Nombre del rol" htmlFor={nameId}>
            <Input
              ref={nameRef}
              id={nameId}
              value={name}
              onChange={(event) => setName(event.target.value)}
              readOnly={sending}
              maxLength={80}
              autoComplete="off"
              required
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? `${nameId}-error` : undefined}
            />
            {errors.name && (
              <p id={`${nameId}-error`} className="mt-1 text-sm font-semibold text-danger">
                {errors.name}
              </p>
            )}
          </Field>
        }
        secondary={
          <>
            <Field label="Tipo">
              <RecordValue>
                <Badge tone="brand">Personalizado</Badge>
              </RecordValue>
            </Field>
            <Field label="Permisos">
              <RecordValue>{selected.size}</RecordValue>
            </Field>
          </>
        }
        tabsLabel="Ajustes del rol"
        tabs={[
          {
            id: 'permissions',
            label: 'Permisos',
            content: (
              <fieldset className="flex min-w-0 flex-col gap-3" aria-describedby={errors.permissions ? 'permissions-error' : undefined}>
                <legend className="mb-1 text-sm font-semibold">Permisos del catálogo</legend>
                <p className="text-sm text-ink-soft" aria-live="polite">
                  {selected.size === 0 ? 'Aún no eligió ningún permiso.' : `${selected.size} ${selected.size === 1 ? 'permiso elegido' : 'permisos elegidos'}.`} Marque lo que el
                  rol puede hacer con cada recurso. El título de una columna y los botones de cada servicio marcan varios a la vez. El rol
                  nunca llega más lejos que los roles base.
                </p>
                <PermissionEditor catalogue={catalogue} selected={selected} onChange={setSelected} disabled={sending} />
                {errors.permissions && (
                  <p id="permissions-error" role="alert" className="text-sm font-semibold text-danger">
                    {errors.permissions}
                  </p>
                )}
              </fieldset>
            ),
          },
        ]}
      />

      {result && !result.ok && <FailureNotice failure={result.failure} {...failureTexts(result, !!role)} />}
      {!role && result?.ok && (
        <Alert tone="success" focus title={`Rol “${result.data.name}” creado`}>
          <p>Crear el rol no se lo concede a nadie.</p>
        </Alert>
      )}

    </form>
  )
}
