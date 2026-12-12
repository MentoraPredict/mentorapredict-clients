import { useRef, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import type { components } from '@/api/contract/identity'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { TextField } from '@/components/molecules/TextField'
import { createRole, type Role } from '../identity/api'
import { FailureNotice } from '../identity/FailureNotice'
import { groupPermissions, permissionLabel } from './permissions'

const unknownPermissions = (body: unknown) =>
  (body as Partial<components['schemas']['UnknownPermissionsResponse']> | null)?.unknownPermissions ?? []

function failureTexts(result: Extract<ApiResult<Role>, { ok: false }>) {
  switch (result.failure) {
    case 'conflict':
      return { title: 'Ya existe un rol con ese nombre', body: 'El rol no se creó. Elija otro nombre.' }
    case 'unprocessable':
      return {
        title: 'Hay permisos que no están en el catálogo',
        body: `El rol no se creó. Permisos rechazados: ${unknownPermissions(result.body).join(', ') || 'sin detalle'}.`,
      }
    case 'unavailable':
      return {
        title: 'Servicio no disponible',
        body: 'No se confirmó la creación del rol. Antes de reintentar, revise la lista de roles.',
      }
    default:
      return {}
  }
}

export function RoleForm({ catalogue, onCreated }: { catalogue: string[]; onCreated: (role: Role) => void }) {
  const api = useApi()
  const [name, setName] = useState('')
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [errors, setErrors] = useState<{ name?: string; permissions?: string }>({})
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<ApiResult<Role> | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  const toggle = (code: string) =>
    setSelected((current) => {
      const next = new Set(current)
      if (!next.delete(code)) next.add(code)
      return next
    })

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
    const answer = await createRole(api, { name: trimmed, permissions: catalogue.filter((c) => selected.has(c)) })
    setSending(false)
    setResult(answer)
    if (answer.ok) {
      onCreated(answer.data)
      setName('')
      setSelected(new Set())
    }
  }

  return (
    <Card className="p-6">
      <h2 className="mb-4 text-xl font-bold">Nuevo rol</h2>
      <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
        <TextField
          ref={nameRef}
          label="Nombre del rol"
          hint="Hasta 80 caracteres. No distingue mayúsculas dentro de la institución."
          error={errors.name}
          value={name}
          onChange={(event) => setName(event.target.value)}
          readOnly={sending}
          maxLength={80}
          autoComplete="off"
          required
        />

        <fieldset className="flex flex-col gap-4" aria-describedby={errors.permissions ? 'permissions-error' : undefined}>
          <legend className="mb-2 text-sm font-semibold">Permisos del catálogo</legend>
          {groupPermissions(catalogue).map(([group, codes]) => (
            <fieldset key={group} className="rounded-card border border-line p-4">
              <legend className="px-1 font-semibold">{group}</legend>
              <div className="grid gap-1 sm:grid-cols-2">
                {codes.map((code) => (
                  <label key={code} className="flex min-h-11 items-start gap-3 py-1.5">
                    <input
                      type="checkbox"
                      className="mt-1 size-4 accent-brand"
                      checked={selected.has(code)}
                      onChange={() => toggle(code)}
                      disabled={sending}
                    />
                    <span>
                      {permissionLabel(code)}
                      <span className="block font-mono text-xs text-ink-soft">{code}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {errors.permissions && (
            <p id="permissions-error" role="alert" className="text-sm font-semibold text-danger">
              {errors.permissions}
            </p>
          )}
        </fieldset>

        {result && !result.ok && <FailureNotice failure={result.failure} {...failureTexts(result)} />}
        {result?.ok && (
          <Alert tone="success" focus title={`Rol “${result.data.name}” creado`}>
            <p>Crear el rol no se lo concede a nadie.</p>
          </Alert>
        )}

        <div>
          <Button type="submit" busy={sending}>
            {sending ? 'Guardando…' : 'Guardar rol'}
          </Button>
        </div>
      </form>
    </Card>
  )
}
