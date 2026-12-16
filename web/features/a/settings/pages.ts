import { CalendarRange, KeyRound, LayoutTemplate, LifeBuoy, ListChecks, Network, School, ShieldCheck } from 'lucide-react'
import type { AppPage } from '@/navigation/types'

/** Options of the application "Configuración". */
export const settingsPages: readonly AppPage[] = [
  { path: '', label: 'Datos de la institución', description: 'Nombre, código AMIE y características.', icon: School },
  { path: 'periods', label: 'Periodos de calificación', description: 'Número y tipo de periodos del año lectivo.', icon: CalendarRange },
  { path: 'roles', label: 'Roles', description: 'Los de la plataforma y los de su institución.', icon: ShieldCheck },
  { path: 'permissions', label: 'Permisos', description: 'Todo lo que se puede permitir en la plataforma.', icon: ListChecks },
  { path: 'access-methods', label: 'Métodos de acceso', description: 'Formas de ingreso, su orden y el respaldo.', icon: KeyRound },
  { path: 'views', label: 'Vistas', description: 'Cambie lo que muestran las pantallas, sin tocar su código.', icon: LayoutTemplate, preview: true },
  { path: 'server-actions', label: 'Acciones de servidor', description: 'Las llamadas a servicios que usa el sistema y las propias, para probarlas.', icon: Network, preview: true },
  { path: 'support', label: 'Acceso de soporte', description: 'Apruebe accesos excepcionales.', icon: LifeBuoy, preview: true },
]
