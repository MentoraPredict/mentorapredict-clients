import { Card } from '@/components/atoms/Card'
import type { EstadoAsistencia } from './api'
import { countStates } from './summary'

const ITEMS = [
  ['presentes', 'Presentes'],
  ['atrasos', 'Atrasos'],
  ['faltasJustificadas', 'Faltas justificadas'],
  ['faltasInjustificadas', 'Faltas injustificadas'],
  ['permisos', 'Permisos'],
] as const

export function AttendanceSummary({ states }: { states: EstadoAsistencia[] }) {
  const counts = countStates(states)
  return (
    <Card className="p-5">
      <dl aria-label="Resumen de asistencia" className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {ITEMS.map(([key, label]) => (
          <div key={key}>
            <dt className="text-sm font-semibold text-ink-soft">{label}</dt>
            <dd className="text-2xl font-bold">{counts[key]}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
