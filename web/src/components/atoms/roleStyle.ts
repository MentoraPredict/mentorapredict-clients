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
} from 'lucide-react'
import { isBaseRole, type BaseRole, type InstitutionRole } from '@/auth/roles'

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

/** The icon of a role, and the value of `data-role` that gives it its colour (styles/index.css). */
export const roleStyle = (role: InstitutionRole) =>
  isBaseRole(role) ? { key: role, icon: ICONS[role] } : { key: 'CUSTOM', icon: UserCog }
