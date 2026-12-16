import { ScrollText, ShieldCheck, TriangleAlert } from 'lucide-react'
import type { AppPage } from '@/navigation/types'

/** Options of the application "Auditoría". The side bar and the summary use them. */
export const auditPages: readonly AppPage[] = [
  { path: '', label: 'Registros', description: 'Quién vio o cambió qué, y cuándo.', icon: ScrollText },
  { path: 'integrity', label: 'Integridad', description: 'Compruebe que nadie alteró la bitácora.', icon: ShieldCheck },
  { path: 'alerts', label: 'Alertas', description: 'Lo que la auditoría detectó fuera de lo habitual.', icon: TriangleAlert },
]
