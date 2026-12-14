import type { Ref } from 'react'
import { Input } from '@/components/atoms/Input'
import { Field } from '@/components/molecules/Field'
import { PermissionEditor } from './PermissionEditor'

export function RoleNameField({
  id,
  inputRef,
  value,
  onChange,
  readOnly,
  error,
}: {
  id: string
  inputRef: Ref<HTMLInputElement>
  value: string
  onChange: (value: string) => void
  readOnly: boolean
  error: string | undefined
}) {
  return (
    <Field label="Nombre del rol" htmlFor={id}>
      <Input
        ref={inputRef}
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        readOnly={readOnly}
        maxLength={80}
        autoComplete="off"
        required
        {...(error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {})}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </Field>
  )
}

const chosenText = (count: number) => {
  if (count === 0) return 'Aún no eligió ningún permiso.'
  return `${count} ${count === 1 ? 'permiso elegido' : 'permisos elegidos'}.`
}

export function RolePermissions({
  catalogue,
  selected,
  onChange,
  disabled,
  error,
}: {
  catalogue: string[]
  selected: ReadonlySet<string>
  onChange: (next: ReadonlySet<string>) => void
  disabled: boolean
  error: string | undefined
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-3" aria-describedby={error ? 'permissions-error' : undefined}>
      <legend className="mb-1 text-sm font-semibold">Permisos del catálogo</legend>
      <p className="text-sm text-ink-soft" aria-live="polite">
        {chosenText(selected.size)} Marque lo que el rol puede hacer con cada recurso. El título de una columna y los botones de cada
        servicio marcan varios a la vez. El rol nunca llega más lejos que los roles base.
      </p>
      <PermissionEditor catalogue={catalogue} selected={selected} onChange={onChange} disabled={disabled} />
      {error && (
        <p id="permissions-error" role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </fieldset>
  )
}
