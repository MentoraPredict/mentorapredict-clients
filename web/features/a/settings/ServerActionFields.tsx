import type { ServerAction } from '@mentorapredict/core/orm/serverActions'
import { Copy, Trash2 } from 'lucide-react'
import { Button } from '@/components/atoms/Button'
import { Input } from '@/components/atoms/Input'
import { Select } from '@/components/atoms/Select'
import type { ActionItem } from '@/components/molecules/ActionsMenu'
import { Alert } from '@/components/molecules/Alert'
import { Field } from '@/components/molecules/Field'
import { RecordValue } from '@/components/templates/RecordSheet'
import { registeredModels } from '@/views/registries'

/** What the menu of one action offers. A system action can only be copied. */
export function actionMenu(action: ServerAction | undefined, duplicate: () => void, remove: () => void): ActionItem[] {
  if (!action) return []
  const items: ActionItem[] = [{ id: 'duplicate', label: 'Duplicar', icon: Copy, onSelect: duplicate }]
  if (action.source !== 'system') items.push({ id: 'delete', label: 'Eliminar', icon: Trash2, danger: true, onSelect: remove })
  return items
}

export function DeleteActionConfirm({ name, onConfirm, onCancel }: { name: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Alert tone="warning" title="¿Eliminar la acción?">
      <p>Se borrará «{name}». Las pantallas y los servicios no se tocan; solo desaparece esta acción de la lista.</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="danger" onClick={onConfirm}>
          Sí, eliminar
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </Alert>
  )
}

function ModelSelect({ value, onChange, disabled }: { value: string; onChange: (model: string) => void; disabled: boolean }) {
  const models = registeredModels()
  // A model that no longer exists stays listed, so that it is not lost by saving.
  const unknown = !!value && !models.some((model) => model.name === value)
  return (
    <Select id="action-model" value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled} className="w-full max-w-72">
      <option value="">Ninguno</option>
      {unknown && <option value={value}>{value}</option>}
      {models.map((model) => (
        <option key={model.name} value={model.name}>
          {model.name}
        </option>
      ))}
    </Select>
  )
}

export function ServerActionFields({
  name,
  nameError,
  model,
  system,
  onName,
  onModel,
}: {
  name: string
  nameError: string | undefined
  model: string
  system: boolean
  onName: (event: { target: { value: string } }) => void
  onModel: (model: string) => void
}) {
  return (
    <>
      <Field label="Nombre de acción" htmlFor="action-name">
        <RecordValue>
          <Input
            id="action-name"
            value={name}
            onChange={onName}
            readOnly={system}
            maxLength={120}
            required={!system}
            {...(nameError ? { 'aria-invalid': true, 'aria-describedby': 'action-name-error' } : {})}
          />
          {nameError && (
            <p id="action-name-error" className="w-full text-sm font-semibold text-danger">
              {nameError}
            </p>
          )}
        </RecordValue>
      </Field>
      <Field label="Modelo" htmlFor="action-model">
        <RecordValue>
          <ModelSelect value={model} onChange={onModel} disabled={system} />
        </RecordValue>
      </Field>
      <Field label="Acción a realizar">
        <RecordValue>Ejecutar código Java</RecordValue>
      </Field>
    </>
  )
}
