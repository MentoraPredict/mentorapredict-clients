import type { Area, EducationModel, Funding, OfferType, Regime } from './contract'

/** Names of the modules of the product (DOC-REQ-01, section 4.1). */
export const MODULES: Record<string, { name: string; description: string }> = {
  'MOD-01': { name: 'Núcleo institucional', description: 'Usuarios, personas, año lectivo y estructura académica.' },
  'MOD-02': { name: 'Admisión y matrícula', description: 'Postulación, cupos, matrícula y traslados.' },
  'MOD-03': { name: 'Evaluación y promoción', description: 'Calificaciones, libretas, actas y promoción.' },
  'MOD-04': { name: 'Asistencia', description: 'Registro por clase y justificaciones.' },
  'MOD-05': { name: 'Comunicación', description: 'Comunicados, mensajes y notificaciones.' },
  'MOD-06': { name: 'Bienestar DECE', description: 'Casos, derivaciones y seguimiento confidencial.' },
  'MOD-07': { name: 'Alerta temprana', description: 'Indicadores y alertas de riesgo.' },
  'MOD-08': { name: 'Analítica y reportes', description: 'Tableros, reportes y exportaciones.' },
  'MOD-09': { name: 'Pensiones y finanzas', description: 'Pensiones, cobros y comprobantes.' },
  'MOD-10': { name: 'Integraciones', description: 'Conectores con sistemas externos.' },
  'MOD-11': { name: 'Convivencia y conducta', description: 'Código de convivencia, incidentes y medidas.' },
  'MOD-12': { name: 'Federación de identidad y Active Directory', description: 'Ingreso con la identidad de la institución.' },
  'MOD-14': { name: 'Aula virtual', description: 'Aulas, contenidos, tareas y cuestionarios.' },
  'MOD-15': { name: 'Bachillerato Técnico', description: 'Proyectos, prácticas y competencias técnicas.' },
}

export const moduleName = (code: string) => MODULES[code]?.name ?? code

export const FUNDING_NAMES: Record<Funding, string> = {
  FISCAL: 'Fiscal',
  FISCOMISIONAL: 'Fiscomisional',
  MUNICIPAL: 'Municipal',
  PARTICULAR: 'Particular',
}

export const REGIME_NAMES: Record<Regime, string> = {
  SIERRA_AMAZONIA: 'Sierra y Amazonía',
  COSTA_GALAPAGOS: 'Costa y Galápagos',
}

export const EDUCATION_MODEL_NAMES: Record<EducationModel, string> = {
  HISPANA: 'Hispana',
  INTERCULTURAL_BILINGUE: 'Intercultural bilingüe',
}

export const OFFER_TYPE_NAMES: Record<OfferType, string> = {
  ORDINARIA: 'Ordinaria',
  EXTRAORDINARIA: 'Extraordinaria (jóvenes y adultos, otras ofertas)',
}

export const AREA_NAMES: Record<Area, string> = { URBANA: 'Urbana', RURAL: 'Rural' }

/** `code` of the body of a 409, in words. */
export function tenantRejection(body: unknown): string {
  const { code, modules } = (body ?? {}) as { code?: unknown; modules?: unknown }
  const names = Array.isArray(modules) ? modules.map((item) => moduleName(String(item))).join(', ') : ''
  switch (code) {
    case 'MISSING_DEPENDENCY':
      return `Primero active: ${names}.`
    case 'REQUIRED_BY_ACTIVE_MODULE':
      return `Otro módulo activo lo necesita: ${names}.`
    case 'NOT_ALLOWED_FOR_FUNDING':
      return 'Las pensiones solo se permiten en instituciones particulares o fiscomisionales.'
    case 'MANDATORY_MODULE':
      return 'Este módulo es obligatorio.'
    case 'FUNDING_CONFLICTS_WITH_MODULE':
      return 'Desactive primero el módulo de pensiones para cambiar el sostenimiento.'
    case 'CLASSIFICATION_CONFLICTS_WITH_PERIODS':
      return 'Con ese sostenimiento, modelo y oferta la institución trabaja con 3 periodos, y los vigentes son otros. Los cambios de periodos se programan para un año lectivo próximo.'
    case 'VALID_FROM_IN_THE_PAST':
      return 'La fecha de inicio no puede ser anterior a hoy.'
    case 'VALID_FROM_NOT_AFTER_TODAY':
      return 'Los periodos de calificación solo cambian para un año lectivo próximo: la fecha de inicio debe ser posterior a hoy.'
    case 'VALID_FROM_NOT_AFTER_LATEST':
      return 'La fecha de inicio debe ser posterior a la de la última versión. Si una versión programada es incorrecta, archívela primero.'
    case 'FUNDING_NOT_REGISTERED':
      return 'Registre primero el sostenimiento de la institución: sin él no se sabe qué periodos le corresponden.'
    case 'PERIODS_MUST_BE_THREE':
      return 'Una institución fiscal ordinaria trabaja con 3 periodos.'
    case 'PERIODS_OUT_OF_RANGE':
      return 'Esta institución elige de 2 a 12 periodos.'
    case 'VERSION_NOT_SCHEDULED':
      return 'Solo se archiva una versión que todavía no rige.'
    default:
      return 'El servidor rechazó el cambio.'
  }
}
