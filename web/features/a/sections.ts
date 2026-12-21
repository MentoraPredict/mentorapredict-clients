import {
  Activity,
  Banknote,
  Blocks,
  BriefcaseBusiness,
  ClipboardCheck,
  FileText,
  Handshake,
  Landmark,
  Plug,
  Receipt,
  ScrollText,
  Settings,
  Users,
  Wallet,
} from 'lucide-react'
import { lazy } from 'react'
import type { Section } from '@/navigation/types'
import { auditPages } from './audit/pages'
import { integrationPages } from './integrations/pages'
import { modulePages } from './modules/pages'
import { settingsPages } from './settings/pages'
import { userPages } from './users/pages'

/** Sections of module A (DOC-A-UXD-02, sections 4 and 5). */
export const moduleASections = [
  { id: 'users', path: 'users', label: 'Usuarios', description: 'Cuentas de la institución, sus roles y sus sesiones.', icon: Users, page: lazy(() => import('./users/UsersPage')), pages: userPages },
  { id: 'modules', path: 'modules', label: 'Módulos', description: 'Sus módulos y los que puede adquirir.', icon: Blocks, page: lazy(() => import('./modules/ModulesAppPage')), pages: modulePages },
  { id: 'settings', path: 'settings', label: 'Configuración', description: 'Datos de la institución, roles, permisos y formas de ingreso.', icon: Settings, page: lazy(() => import('./settings/SettingsPage')), pages: settingsPages },
  { id: 'integrations', path: 'integrations', label: 'Integraciones', description: 'n8n, webhooks y modelos de IA, y el estado de los envíos.', icon: Plug, page: lazy(() => import('./integrations/IntegrationsPage')), pages: integrationPages },
  { id: 'billing', path: 'billing', label: 'Cobros', description: 'Cobros y pagos de la institución.', icon: Wallet, requiresModule: 'MOD-09' },
  { id: 'audit', path: 'audit', label: 'Auditoría', description: 'Accesos y cambios de la institución.', icon: ScrollText, page: lazy(() => import('./audit/AuditPage')), pages: auditPages },
  { id: 'fee-concepts', path: 'fee-concepts', label: 'Conceptos de cobro', description: 'Matrícula, pensión y otros rubros.', icon: Landmark, requiresModule: 'MOD-09' },
  { id: 'obligations', path: 'obligations', label: 'Obligaciones', description: 'Obligaciones y descuentos.', icon: ClipboardCheck, requiresModule: 'MOD-09' },
  { id: 'payments', path: 'payments', label: 'Pagos', description: 'Registro y consulta de pagos.', icon: Banknote, requiresModule: 'MOD-09' },
  { id: 'reconciliation', path: 'reconciliation', label: 'Conciliación', description: 'Conciliación con las pasarelas.', icon: Activity, requiresModule: 'MOD-09' },
  { id: 'receipts', path: 'receipts', label: 'Comprobantes', description: 'Comprobantes y estados de cuenta.', icon: Receipt, requiresModule: 'MOD-09' },
  { id: 'area-projects', path: 'area-projects', label: 'Proyectos de área', description: 'Proyectos de Bachillerato Técnico.', icon: BriefcaseBusiness, requiresModule: 'MOD-15' },
  { id: 'internships', path: 'internships', label: 'Prácticas y convenios', description: 'Prácticas, convenios y requisitos.', icon: Handshake, requiresModule: 'MOD-15' },
  { id: 'technical-students', path: 'technical-students', label: 'Estudiantes de mi figura', description: 'Estudiantes de la figura profesional.', icon: Users, requiresModule: 'MOD-15' },
  { id: 'competencies', path: 'competencies', label: 'Evaluación de competencias', description: 'Evaluación por módulo formativo.', icon: FileText, requiresModule: 'MOD-15' },
] as const satisfies readonly Section[]
