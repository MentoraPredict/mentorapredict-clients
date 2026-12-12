import { Check, Clock, FileCheck2, ShieldCheck, X, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/atoms/Badge'
import type { EstadoAsistencia } from './api'
import { STATE_LABELS } from './format'

const ICONS: Record<EstadoAsistencia, LucideIcon> = {
  PRESENTE: Check,
  ATRASO: Clock,
  FALTA_JUSTIFICADA: FileCheck2,
  FALTA_INJUSTIFICADA: X,
  PERMISO: ShieldCheck,
}

export function AttendanceStateBadge({ estado }: { estado: EstadoAsistencia }) {
  const Icon = ICONS[estado]
  return (
    <Badge tone={estado === 'PRESENTE' ? 'brand' : 'neutral'}>
      <Icon className="size-3.5" aria-hidden="true" />
      {STATE_LABELS[estado]}
    </Badge>
  )
}
