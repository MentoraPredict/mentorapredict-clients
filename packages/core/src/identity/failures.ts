import type { Failure } from '../api'

/** What the screens say for each failure of the API, unless they have a better text. */
export const FAILURE_TEXTS: Record<Failure, { title: string; body: string }> = {
  invalid: { title: 'Datos inválidos', body: 'El servidor rechazó los datos. Revíselos e intente de nuevo.' },
  unauthenticated: { title: 'La sesión no es válida', body: 'Ingrese de nuevo para continuar.' },
  forbidden: { title: 'No tiene permiso', body: 'El servidor no autorizó esta operación con su cuenta.' },
  'not-found': { title: 'No encontrado', body: 'El servidor no encontró lo que se pidió.' },
  conflict: { title: 'Conflicto', body: 'La solicitud choca con datos que ya existen.' },
  unprocessable: { title: 'No se pudo procesar', body: 'El servidor no aceptó el contenido de la solicitud.' },
  unavailable: { title: 'Servicio no disponible', body: 'No se pudo completar la operación. Intente de nuevo en unos minutos.' },
  unexpected: { title: 'Ocurrió un error inesperado', body: 'Intente de nuevo. Si continúa, consulte con el soporte.' },
}

/** Only these failures can be overcome by repeating the same request. */
export const isRetryable = (failure: Failure) => failure === 'unavailable' || failure === 'unexpected'
