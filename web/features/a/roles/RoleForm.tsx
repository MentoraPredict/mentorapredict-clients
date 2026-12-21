import { useId, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useApi } from '@/api/apiContext'
import { SaveActions } from '@/app/SaveActions'
import type { ApiResult } from '@/api/client'
import type { components } from '@/api/contract/identity'
import { Badge } from '@/components/atoms/Badge'
import { Alert } from '@/components/molecules/Alert'
import { Field } from '@/components/molecules/Field'
import { RecordSheet, RecordValue } from '@/components/templates/RecordSheet'
import { createRole, updateRole, type Role } from '../identity/api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { RoleNameField, RolePermissions } from './RoleFields'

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

/** What the form starts with: the role being edited, the one being duplicated, or nothing. */
function startOf(role: RoleFormProps['role'], copy: RoleFormProps['copy'], catalogue: string[]) {
  const source = role ?? copy
  return {
    name: role?.name ?? (copy ? `Copia de ${copy.name}`.slice(0, 80) : ''),
    selected: new Set(source ? source.permissions.filter((code) => catalogue.includes(code)) : []),
  }
}

export function RoleForm({ catalogue, onCreated, copy, role, onCancel }: RoleFormProps) {
  const api = useApi()
  const nameId = useId()
  const formId = useId()
  const navigate = useNavigate()
  const [start] = useState(() => startOf(role, copy, catalogue))
  const [name, setName] = useState(start.name)
  const [selected, setSelected] = useState<ReadonlySet<string>>(start.selected)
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
        fields={<RoleNameField id={nameId} inputRef={nameRef} value={name} onChange={setName} readOnly={sending} error={errors.name} />}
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
              <RolePermissions catalogue={catalogue} selected={selected} onChange={setSelected} disabled={sending} error={errors.permissions} />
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
