import { Eye, ScrollText, ShieldAlert, ShieldCheck, TriangleAlert } from 'lucide-react'
import type { AppPage } from '@/navigation/types'

/** Options of the application "Auditoría". The side bar and the summary use them. */
export const auditPages: readonly AppPage[] = [
  { path: '', label: 'Registros', description: 'Quién vio o cambió qué, y cuándo.', icon: ScrollText },
  { path: 'integrity', label: 'Integridad', description: 'Compruebe que nadie alteró la bitácora.', icon: ShieldCheck },
  { path: 'alerts', label: 'Alertas', description: 'Lo que la auditoría detectó fuera de lo habitual.', icon: TriangleAlert },
  { path: 'access-report', label: 'Accesos a un dato', description: 'Con qué rol y para qué se vio un dato.', icon: Eye },
  { path: 'breaches', label: 'Brechas', description: 'Incidentes y el plazo para avisar a los afectados.', icon: ShieldAlert },
]
