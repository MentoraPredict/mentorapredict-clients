import {
  Activity,
  Banknote,
  BriefcaseBusiness,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Handshake,
  KeyRound,
  Landmark,
  LifeBuoy,
  LogOut,
  Plug,
  Receipt,
  ScrollText,
  Settings,
  UserRoundCog,
  Users,
  Wallet,
} from 'lucide-react-native'
import type { ModuleSection } from '@/navigation/types'
import { RevokeSessionsScreen } from './sessions/RevokeSessionsScreen'
import { SupportApprovalScreen } from './support/SupportApprovalScreen'
import { UserRolesScreen } from './user-roles/UserRolesScreen'

/** On a phone: consultations, approvals and urgent actions (MPC-614). Creating and configuring is on the web. */
export const userPages = [
  { path: '', label: 'Resumen', short: 'Resumen', description: 'Qué puede hacer desde el teléfono.', icon: ClipboardList },
  { path: 'asignar-roles', label: 'Roles de un usuario', short: 'Roles', description: 'Consulte los roles de una persona.', icon: UserRoundCog, screen: UserRolesScreen },
  { path: 'sesiones', label: 'Revocar sesiones', short: 'Sesiones', description: 'Cierre todas las sesiones de un usuario.', icon: LogOut, screen: RevokeSessionsScreen },
  { path: 'soporte', label: 'Acceso de soporte', short: 'Soporte', description: 'Apruebe accesos excepcionales.', icon: LifeBuoy, screen: SupportApprovalScreen, preview: true },
] as const

/** Sections of module A (DOC-A-UXD-02, sections 4 and 5). */
export const moduleASections: readonly ModuleSection[] = [
  { id: 'users', icon: Users, pages: userPages },
  { id: 'access-methods', icon: KeyRound, webOnly: true },
  { id: 'settings', icon: Settings, webOnly: true },
  { id: 'integrations', icon: Plug, webOnly: true },
  { id: 'billing', icon: Wallet },
  { id: 'audit', icon: ScrollText },
  { id: 'fee-concepts', icon: Landmark },
  { id: 'obligations', icon: ClipboardCheck },
  { id: 'payments', icon: Banknote },
  { id: 'reconciliation', icon: Activity },
  { id: 'receipts', icon: Receipt },
  { id: 'area-projects', icon: BriefcaseBusiness },
  { id: 'internships', icon: Handshake },
  { id: 'technical-students', icon: Users },
  { id: 'competencies', icon: FileText },
]
