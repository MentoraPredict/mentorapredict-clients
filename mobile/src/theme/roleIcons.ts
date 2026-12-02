import { isBaseRole, type BaseRole, type InstitutionRole } from '@mentorapredict/core/roles'
import {
  BookOpen,
  CircleDollarSign,
  Eye,
  FileText,
  Flag,
  GraduationCap,
  HeartHandshake,
  House,
  ShieldCheck,
  UserCog,
  Wrench,
  type LucideIcon,
} from 'lucide-react-native'

/** The same icons as the web (DOC-UXD-06). */
const ICONS: Record<BaseRole, LucideIcon> = {
  ADM: ShieldCheck,
  AUT: Flag,
  SEC: FileText,
  INS: Eye,
  DOC: BookOpen,
  EST: GraduationCap,
  REP: House,
  DEC: HeartHandshake,
  FIN: CircleDollarSign,
  CTE: Wrench,
}

export const roleIcon = (role: InstitutionRole) => (isBaseRole(role) ? ICONS[role] : UserCog)
