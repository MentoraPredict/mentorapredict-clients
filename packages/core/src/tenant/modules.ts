import type { Area, Funding, Regime } from './contract'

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
    case 'AMIE_IN_USE':
      return 'Ese código AMIE ya está registrado.'
    case 'AMIE_REQUIRED':
      return 'El código AMIE ya registrado no se puede borrar.'
    case 'FUNDING_CONFLICTS_WITH_MODULE':
      return 'Desactive primero el módulo de pensiones para cambiar el sostenimiento.'
    default:
      return 'El servidor rechazó el cambio.'
  }
}
