import type { ModuleSetting } from '@mentorapredict/core/tenant/api'

export type ModuleState = 'mandatory' | 'active' | 'inactive' | 'outside'

/** The state of a module for this institution: required, on, off, or not in its plan. */
export const stateOf = (module: ModuleSetting): ModuleState => {
  if (module.mandatory) return 'mandatory'
  if (!module.contracted) return 'outside'
  return module.enabled ? 'active' : 'inactive'
}

export const STATE_TEXT: Record<ModuleState, string> = {
  mandatory: 'Obligatorio',
  active: 'Activo',
  inactive: 'Desactivado',
  outside: 'Fuera del plan',
}

/** The page of one module. */
export const modulePath = (code: string) => `/modules/${code}`
