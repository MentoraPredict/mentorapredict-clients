import { UserPlus, Users } from 'lucide-react'
import type { AppPage } from '@/navigation/types'

/** Options of the application "Usuarios". The side bar and the summary use them. */
export const userPages: readonly AppPage[] = [
  { path: '', label: 'Usuarios', description: 'Las cuentas de la institución.', icon: Users },
  { path: 'new', label: 'Nuevo usuario', description: 'Cuenta local o invitación por correo.', icon: UserPlus, hidden: true },
]
