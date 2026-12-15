/** A part of the application that a role can see. The icons and screens belong to each client. */
export interface SectionInfo {
  /** First path segment. An empty text is the home page. */
  path: string
  label: string
  description: string
  /** Optional module of the plan. Without it the section is not shown (RN-107). */
  requiresModule?: `MOD-${string}`
}

/** Single catalogue of sections (DOC-UXD-04, section 3). A test of the web keeps it in step. */
export const SECTION_INFO = {
  home: { path: '', label: 'Inicio', description: 'Sus aplicaciones.' },
  help: { path: 'ayuda', label: 'Ayuda', description: 'Manuales y soporte.' },

  // Module A
  users: { path: 'usuarios', label: 'Usuarios', description: 'Cuentas de la institución, sus roles y sus sesiones.' },
  modules: { path: 'modulos', label: 'Módulos', description: 'Sus módulos y los que puede adquirir.' },
  settings: { path: 'configuracion', label: 'Configuración', description: 'Datos de la institución, roles, permisos y formas de ingreso.' },
  integrations: { path: 'integraciones', label: 'Integraciones', description: 'n8n, webhooks y modelos de IA, y el estado de los envíos.' },
  billing: { path: 'cobros', label: 'Cobros', description: 'Cobros y pagos de la institución.', requiresModule: 'MOD-09' },
  audit: { path: 'auditoria', label: 'Auditoría', description: 'Accesos y cambios de la institución.' },
  'fee-concepts': { path: 'conceptos-de-cobro', label: 'Conceptos de cobro', description: 'Matrícula, pensión y otros rubros.', requiresModule: 'MOD-09' },
  obligations: { path: 'obligaciones', label: 'Obligaciones', description: 'Obligaciones y descuentos.', requiresModule: 'MOD-09' },
  payments: { path: 'pagos', label: 'Pagos', description: 'Registro y consulta de pagos.', requiresModule: 'MOD-09' },
  reconciliation: { path: 'conciliacion', label: 'Conciliación', description: 'Conciliación con las pasarelas.', requiresModule: 'MOD-09' },
  receipts: { path: 'comprobantes', label: 'Comprobantes', description: 'Comprobantes y estados de cuenta.', requiresModule: 'MOD-09' },
  'area-projects': { path: 'proyectos-de-area', label: 'Proyectos de área', description: 'Proyectos de Bachillerato Técnico.', requiresModule: 'MOD-15' },
  internships: { path: 'practicas', label: 'Prácticas y convenios', description: 'Prácticas, convenios y requisitos.', requiresModule: 'MOD-15' },
  'technical-students': { path: 'estudiantes-tecnicos', label: 'Estudiantes de mi figura', description: 'Estudiantes de la figura profesional.', requiresModule: 'MOD-15' },
  competencies: { path: 'evaluacion-tecnica', label: 'Evaluación de competencias', description: 'Evaluación por módulo formativo.', requiresModule: 'MOD-15' },

  // Module B
  enrollment: { path: 'matricula', label: 'Matrícula y expedientes', description: 'Matrícula y expedientes de estudiantes.', requiresModule: 'MOD-02' },
  documents: { path: 'documentos-oficiales', label: 'Documentos oficiales', description: 'Libretas y certificados.' },
  family: { path: 'familia', label: 'Familia', description: 'Resumen de sus representados.' },
  'report-card': { path: 'libreta', label: 'Libreta', description: 'Consulta y descarga de la libreta.' },
  announcements: { path: 'comunicados', label: 'Comunicados', description: 'Comunicados de la institución.', requiresModule: 'MOD-05' },
  messages: { path: 'mensajes', label: 'Mensajes', description: 'Mensajes y comunicados.', requiresModule: 'MOD-05' },
  notices: { path: 'avisos', label: 'Avisos', description: 'Avisos de la institución.', requiresModule: 'MOD-05' },
  'ask-help': { path: 'pedir-ayuda', label: 'Pedir ayuda', description: 'Contacto con consejería estudiantil.', requiresModule: 'MOD-06' },
  inbox: { path: 'bandeja', label: 'Bandeja', description: 'Alertas por atender.', requiresModule: 'MOD-06' },
  cases: { path: 'casos', label: 'Casos', description: 'Casos de acompañamiento.', requiresModule: 'MOD-06' },
  agenda: { path: 'agenda', label: 'Agenda', description: 'Intervenciones planificadas.', requiresModule: 'MOD-06' },
  referrals: { path: 'derivaciones', label: 'Derivar', description: 'Derivaciones a consejería estudiantil.', requiresModule: 'MOD-06' },

  // Module C
  classrooms: { path: 'aulas', label: 'Mis aulas', description: 'Aulas, estudiantes y cierre del año.' },
  attendance: { path: 'asistencia', label: 'Asistencia', description: 'Registro y consulta de asistencia.' },
  grades: { path: 'calificaciones', label: 'Calificaciones', description: 'Registro de calificaciones.' },
  'my-grades': { path: 'mis-calificaciones', label: 'Mis calificaciones', description: 'Consulta de sus calificaciones.' },
  tardiness: { path: 'faltas-y-atrasos', label: 'Faltas y atrasos', description: 'Registro de faltas y atrasos.' },
  justifications: { path: 'justificaciones', label: 'Justificaciones', description: 'Revisión de justificaciones.' },
  dashboard: { path: 'tablero', label: 'Tablero', description: 'Estado de la institución.', requiresModule: 'MOD-08' },
  approvals: { path: 'aprobaciones', label: 'Aprobaciones y actas', description: 'Actas y excepciones por aprobar.' },
  reports: { path: 'reportes', label: 'Reportes', description: 'Reportes y exportaciones.', requiresModule: 'MOD-08' },
} as const satisfies Record<string, SectionInfo>

export type SectionId = keyof typeof SECTION_INFO
