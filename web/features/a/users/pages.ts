import { ClipboardList, LifeBuoy, Link2, LogOut, ShieldCheck, SlidersHorizontal, UserCheck, UserPlus } from 'lucide-react'
import type { AppPage } from '@/navigation/types'

/** Options of the application "Usuarios y roles". The side bar and the summary use them. */
export const userPages: readonly AppPage[] = [
  { path: '', label: 'Resumen', description: 'Las tareas de la aplicación.', icon: ClipboardList },
  { path: 'crear-cuenta', label: 'Crear cuenta', description: 'Para una persona ya registrada.', icon: UserPlus },
  { path: 'crear-cuenta-local', label: 'Crear cuenta local', description: 'Para una persona ya registrada.', icon: UserPlus },
  { path: 'roles', label: 'Roles personalizados', description: 'Combine permisos del catálogo.', icon: ShieldCheck },
  { path: 'asignar-roles', label: 'Roles de un usuario', description: 'Asigne y retire roles a una persona.', icon: UserCheck },
  { path: 'sesiones', label: 'Revocar sesiones', description: 'Cierre todas las sesiones de un usuario.', icon: LogOut },
  { path: 'enlazar-keycloak', label: 'Enlazar con Keycloak', description: 'Cuentas que ya existen en Keycloak.', icon: Link2 },
  { path: 'permisos', label: 'Permisos directos', description: 'Concesiones y denegaciones por persona.', icon: SlidersHorizontal, preview: true },
  { path: 'soporte', label: 'Acceso de soporte', description: 'Apruebe accesos excepcionales.', icon: LifeBuoy, preview: true },
]
