import type { Failure } from '@/api/client'

const MODULE_UNAVAILABLE = {
  title: 'Módulo no disponible',
  body: 'La información del módulo de aulas todavía no está publicada por el servicio. Intente más tarde o consulte con la institución.',
}

const NOT_LOADED = {
  title: 'Información no cargada',
  body: 'No se pudo cargar la información del módulo. Revise su conexión e intente de nuevo en unos minutos.',
}

const NOT_SAVED = {
  title: 'Información no guardada',
  body: 'No se pudo completar la operación en el módulo de aulas. Intente de nuevo en unos minutos.',
}

/**
 * Copy of module C when reading data. A missing route and an unreachable service are explained as
 * a module that is not available: never a raw status code or an internal error.
 */
export function moduleFailureTexts(failure: Failure): { title?: string; body?: string } {
  switch (failure) {
    case 'not-found':
      return MODULE_UNAVAILABLE
    case 'unavailable':
    case 'unexpected':
      return NOT_LOADED
    default:
      return {}
  }
}

/** Copy of module C when saving or changing data. */
export function moduleActionFailureTexts(failure: Failure): { title?: string; body?: string } {
  switch (failure) {
    case 'not-found':
      return MODULE_UNAVAILABLE
    case 'unavailable':
    case 'unexpected':
      return NOT_SAVED
    default:
      return {}
  }
}
