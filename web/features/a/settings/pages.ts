import { Blocks, School, Store } from 'lucide-react'
import type { AppPage } from '@/navigation/types'

/** Options of the application "Módulos y configuración". */
export const settingsPages: readonly AppPage[] = [
  { path: '', label: 'Módulos', description: 'Active o desactive los módulos contratados.', icon: Blocks },
  { path: 'catalogo', label: 'Catálogo de módulos', description: 'Módulos que puede incorporar a su plan.', icon: Store },
  { path: 'institucion', label: 'Datos de la institución', description: 'Nombre, código AMIE y características.', icon: School },
]
