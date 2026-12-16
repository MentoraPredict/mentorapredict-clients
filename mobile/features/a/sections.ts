import {
  Activity,
  Banknote,
  Blocks,
  BriefcaseBusiness,
  Building2,
  ClipboardCheck,
  ClipboardList,
  Contact,
  FileText,
  Handshake,
  Landmark,
  LifeBuoy,
  LogOut,
  Plug,
  Receipt,
  ScrollText,
  Settings,
  ShieldAlert,
  TriangleAlert,
  UserRoundCog,
  Users,
  Wallet,
} from 'lucide-react-native'
import type { ModuleSection } from '@/navigation/types'
import { AlertsScreen } from './audit/AlertsScreen'
import { BreachesScreen } from './audit/BreachesScreen'
import { RecordsScreen } from './audit/RecordsScreen'
import { InstitutionScreen } from './institution/InstitutionScreen'
import { ModulesScreen } from './modules/ModulesScreen'
import { PeopleScreen } from './people/PeopleScreen'
import { RevokeSessionsScreen } from './sessions/RevokeSessionsScreen'
import { SupportApprovalScreen } from './support/SupportApprovalScreen'
import { UserRolesScreen } from './user-roles/UserRolesScreen'

/** On a phone: consultations, approvals and urgent actions (MPC-614). Creating and configuring is on the web. */
export const userPages = [
  { path: '', label: 'Resumen', description: 'Qué puede hacer desde el teléfono.', icon: ClipboardList },
  { path: 'personas', label: 'Personas', description: 'Busque una cuenta de la institución.', icon: Contact, screen: PeopleScreen },
  { path: 'asignar-roles', label: 'Roles de un usuario', description: 'Consulte los roles de una persona.', icon: UserRoundCog, screen: UserRolesScreen },
  { path: 'sesiones', label: 'Revocar sesiones', description: 'Cierre todas las sesiones de un usuario.', icon: LogOut, screen: RevokeSessionsScreen },
] as const

/** On a phone, of the settings only the data of the institution, to read, and the approvals that cannot wait. */
export const settingsPages = [
  { path: '', label: 'Resumen', description: 'Qué puede hacer desde el teléfono.', icon: ClipboardList },
  { path: 'institucion', label: 'Datos de la institución', description: 'Consulte lo que está registrado.', icon: Building2, screen: InstitutionScreen },
  { path: 'soporte', label: 'Acceso de soporte', description: 'Apruebe accesos excepcionales.', icon: LifeBuoy, screen: SupportApprovalScreen, preview: true },
] as const

export const modulePages = [{ path: '', label: 'Módulos', description: 'Los módulos de su institución.', icon: Blocks, screen: ModulesScreen }] as const

export const auditPages = [
  { path: '', label: 'Resumen', description: 'Qué puede hacer desde el teléfono.', icon: ClipboardList },
  { path: 'alertas', label: 'Alertas', description: 'Lo detectado fuera de lo habitual.', icon: TriangleAlert, screen: AlertsScreen },
  { path: 'brechas', label: 'Brechas', description: 'Incidentes y el plazo para avisar.', icon: ShieldAlert, screen: BreachesScreen },
  { path: 'registros', label: 'Registros', description: 'Quién vio o cambió qué.', icon: ScrollText, screen: RecordsScreen },
] as const

/** Sections of module A (DOC-A-UXD-02, sections 4 and 5). */
export const moduleASections: readonly ModuleSection[] = [
  { id: 'users', icon: Users, pages: userPages },
  { id: 'modules', icon: Blocks, pages: modulePages },
  { id: 'settings', icon: Settings, pages: settingsPages },
  { id: 'integrations', icon: Plug, webOnly: true },
  { id: 'billing', icon: Wallet },
  { id: 'audit', icon: ScrollText, pages: auditPages },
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
