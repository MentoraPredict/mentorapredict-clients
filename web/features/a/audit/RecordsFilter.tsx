import { PRODUCER_NAMES } from '@mentorapredict/core/audit/texts'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { SelectField } from '@/components/molecules/SelectField'
import { TextField } from '@/components/molecules/TextField'

export const FILTER_KEYS = ['kind', 'producer', 'actorId', 'from', 'to'] as const
export type FilterValues = Record<(typeof FILTER_KEYS)[number], string>

export const NO_FILTER: FilterValues = { kind: '', producer: '', actorId: '', from: '', to: '' }

interface RecordsFilterProps {
  /** What is applied now. */
  value: FilterValues
  users: readonly { userId: string; name: string }[]
  /** The name to show for an identifier that is not among the users. */
  person: (id: string) => string
  onApply: (value: FilterValues) => void
}

/** What the service filters: the type, the service, the person and the days. It is applied when the person asks. */
export function RecordsFilter({ value, users, person, onApply }: RecordsFilterProps) {
  const [draft, setDraft] = useState(value)
  const set = (key: keyof FilterValues) => (event: { target: { value: string } }) => setDraft((previous) => ({ ...previous, [key]: event.target.value }))
  const known = users.some((user) => user.userId === draft.actorId)
  const wrongDays = draft.from !== '' && draft.to !== '' && draft.to < draft.from
  const applied = FILTER_KEYS.some((key) => value[key] !== '')

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!wrongDays) onApply(draft)
  }

  return (
    <Card className="p-4">
      <form noValidate onSubmit={submit} aria-label="Filtros de los registros" className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <SelectField label="Tipo" value={draft.kind} onChange={set('kind')}>
            <option value="">Todos</option>
            <option value="ACCESS">Accesos</option>
            <option value="CHANGE">Cambios</option>
          </SelectField>
          <SelectField label="Servicio" value={draft.producer} onChange={set('producer')}>
            <option value="">Todos</option>
            {Object.entries(PRODUCER_NAMES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </SelectField>
          <SelectField label="Persona" value={draft.actorId} onChange={set('actorId')}>
            <option value="">Todas</option>
            {draft.actorId && !known && <option value={draft.actorId}>{person(draft.actorId)}</option>}
            {users.map((user) => (
              <option key={user.userId} value={user.userId}>
                {user.name}
              </option>
            ))}
          </SelectField>
          <TextField label="Desde el día" type="date" value={draft.from} onChange={set('from')} />
          <TextField label="Hasta el día" type="date" value={draft.to} onChange={set('to')} error={wrongDays ? 'Debe ser igual o posterior al primer día.' : undefined} />
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={wrongDays}>
            Aplicar los filtros
          </Button>
          {applied && (
            <Button type="button" variant="secondary" onClick={() => onApply(NO_FILTER)}>
              Quitar los filtros
            </Button>
          )}
        </div>
      </form>
    </Card>
  )
}
