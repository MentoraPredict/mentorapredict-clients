import type { EstadoAsistencia } from './api'
import { ATTENDANCE_STATES, STATE_LABELS } from './format'

interface AttendanceStateRadiosProps {
  studentId: string
  name: string
  value: EstadoAsistencia
  disabled: boolean
  onChange: (state: EstadoAsistencia) => void
}

export function AttendanceStateRadios({
  studentId,
  name,
  value,
  disabled,
  onChange,
}: AttendanceStateRadiosProps) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="font-semibold">{name}</legend>
      <p className="mt-1 font-mono text-xs break-all text-ink-soft">{studentId}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {ATTENDANCE_STATES.map((state) => {
          const selected = value === state
          return (
            <label
              key={state}
              className={`inline-flex min-h-11 items-center gap-2 rounded-control border px-3 py-2 text-sm focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand ${
                selected ? 'border-brand bg-brand-soft font-semibold' : 'border-control bg-sheet'
              } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-brand'}`}
            >
              <input
                type="radio"
                name={`attendance-${studentId}`}
                value={state}
                checked={selected}
                onChange={() => onChange(state)}
                className="size-4 accent-brand"
              />
              {STATE_LABELS[state]}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
