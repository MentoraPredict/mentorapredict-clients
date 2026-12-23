import type { EstadoAsistencia } from '@mentorapredict/core/classroom/api'
import { Badge } from '@/components/atoms/Badge'
import { STATE_LABELS } from './format'

/** The saved state of a record, always written with its name and never with colour alone. */
export function AttendanceStateBadge({ estado }: { estado: EstadoAsistencia }) {
  return <Badge label={STATE_LABELS[estado]} />
}
