import { LayoutTemplate, Network, School } from 'lucide-react'
import type { AppPage } from '@/navigation/types'

/** Options of the application "Configuración". */
export const settingsPages: readonly AppPage[] = [
  { path: '', label: 'Datos de la institución', description: 'Nombre, código AMIE y características.', icon: School },
  { path: 'views', label: 'Vistas', description: 'Cambie lo que muestran las pantallas, sin tocar su código.', icon: LayoutTemplate, preview: true },
  { path: 'server-actions', label: 'Acciones de servidor', description: 'Las llamadas a servicios que usa el sistema y las propias, para probarlas.', icon: Network, preview: true },
]
