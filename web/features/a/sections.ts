import {
  Activity,
  Banknote,
  BriefcaseBusiness,
  Cable,
  ClipboardCheck,
  FileText,
  Handshake,
  KeyRound,
  Landmark,
  ListOrdered,
  Plug,
  Receipt,
  ScrollText,
  Settings,
  Users,
  Wallet,
} from 'lucide-react'
import { lazy } from 'react'
import type { Section } from '@/navigation/types'
import { settingsPages } from './settings/pages'
import { userPages } from './users/pages'

/** Sections of module A (DOC-A-UXD-02, sections 4 and 5). */
export const moduleASections = [
  { id: 'users', path: 'usuarios', label: 'Usuarios y roles', description: 'Cuentas, roles y permisos de la institución.', icon: Users, page: lazy(() => import('./users/UsersPage')), pages: userPages },
  { id: 'access-methods', path: 'metodos-de-acceso', label: 'Métodos de acceso', description: 'Formas de ingreso, su orden y el respaldo.', icon: KeyRound, page: lazy(() => import('./access-methods/AccessMethodsPage')), pages: [{ path: '', label: 'Orden y activación', description: 'Formas de ingreso y su orden.', icon: ListOrdered }, { path: 'conexion-keycloak', label: 'Conexión con Keycloak', description: 'Servidor, realm y cliente.', icon: Cable }] },
  { id: 'settings', path: 'configuracion', label: 'Módulos y configuración', description: 'Módulos contratados y parámetros.', icon: Settings, page: lazy(() => import('./settings/SettingsPage')), pages: settingsPages },
  { id: 'integrations', path: 'integraciones', label: 'Integraciones', description: 'Conectores y estado de los envíos.', icon: Plug },
  { id: 'billing', path: 'cobros', label: 'Cobros', description: 'Cobros y pagos de la institución.', icon: Wallet, requiresModule: 'MOD-09' },
  { id: 'audit', path: 'auditoria', label: 'Auditoría', description: 'Accesos y cambios de la institución.', icon: ScrollText },
  { id: 'fee-concepts', path: 'conceptos-de-cobro', label: 'Conceptos de cobro', description: 'Matrícula, pensión y otros rubros.', icon: Landmark, requiresModule: 'MOD-09' },
  { id: 'obligations', path: 'obligaciones', label: 'Obligaciones', description: 'Obligaciones y descuentos.', icon: ClipboardCheck, requiresModule: 'MOD-09' },
  { id: 'payments', path: 'pagos', label: 'Pagos', description: 'Registro y consulta de pagos.', icon: Banknote, requiresModule: 'MOD-09' },
  { id: 'reconciliation', path: 'conciliacion', label: 'Conciliación', description: 'Conciliación con las pasarelas.', icon: Activity, requiresModule: 'MOD-09' },
  { id: 'receipts', path: 'comprobantes', label: 'Comprobantes', description: 'Comprobantes y estados de cuenta.', icon: Receipt, requiresModule: 'MOD-09' },
  { id: 'area-projects', path: 'proyectos-de-area', label: 'Proyectos de área', description: 'Proyectos de Bachillerato Técnico.', icon: BriefcaseBusiness, requiresModule: 'MOD-15' },
  { id: 'internships', path: 'practicas', label: 'Prácticas y convenios', description: 'Prácticas, convenios y requisitos.', icon: Handshake, requiresModule: 'MOD-15' },
  { id: 'technical-students', path: 'estudiantes-tecnicos', label: 'Estudiantes de mi figura', description: 'Estudiantes de la figura profesional.', icon: Users, requiresModule: 'MOD-15' },
  { id: 'competencies', path: 'evaluacion-tecnica', label: 'Evaluación de competencias', description: 'Evaluación por módulo formativo.', icon: FileText, requiresModule: 'MOD-15' },
] as const satisfies readonly Section[]
