import { Blocks, Store } from 'lucide-react'
import type { AppPage } from '@/navigation/types'

/** Options of the application "Módulos". */
export const modulePages: readonly AppPage[] = [
  { path: '', label: 'Mis módulos', description: 'Los módulos de su plan, para activarlos o desactivarlos.', icon: Blocks },
  { path: 'catalog', label: 'Catálogo de módulos', description: 'Módulos que puede adquirir o instalar.', icon: Store },
]
