import type { Failure } from '@/api/client'

interface FailureTexts {
  title?: string
  body?: string
}

export function rollCallFailureTexts(failure: Failure): FailureTexts {
  switch (failure) {
    case 'invalid':
      return {
        title: 'Revise la fecha y los estados',
        body: 'El servicio no aceptó la fecha o el estado de algún estudiante. Corrija lo indicado y vuelva a intentar.',
      }
    case 'forbidden':
      return {
        title: 'No puede pasar lista en esta aula',
        body: 'Solo el docente asignado al aula puede registrar su asistencia. Si cree que es un error, consulte con la institución.',
      }
    case 'not-found':
      return {
        title: 'El aula o un estudiante ya no está disponible',
        body: 'Actualice la pantalla; si el aula cambió, vuelva a seleccionarla.',
      }
    case 'conflict':
      return {
        title: 'El pase de lista no se pudo guardar',
        body: 'La sesión o algún registro cambió mientras enviaba. Actualice y revise antes de reintentar.',
      }
    case 'unavailable':
      return {
        title: 'No se confirmó el pase de lista',
        body: 'Puede reintentar con seguridad: la misma clave de envío no crea otra sesión ni duplica registros.',
      }
    case 'unauthenticated':
      return {
        title: 'Su sesión venció',
        body: 'Inicie sesión de nuevo para guardar el pase de lista.',
      }
    default:
      return {
        title: 'Información no guardada',
        body: 'No se pudo guardar el pase de lista en este momento. Intente de nuevo en unos minutos.',
      }
  }
}

export function studentFailureTexts(failure: Failure): FailureTexts {
  switch (failure) {
    case 'invalid':
      return {
        title: 'Revise el período',
        body: 'El servicio no aceptó las fechas. Compruebe que la fecha inicial no sea posterior a la final.',
      }
    case 'forbidden':
      return {
        title: 'No puede consultar esta asistencia',
        body: 'Solo puede ver sus propios registros. Si el problema continúa, consulte con la institución.',
      }
    case 'unavailable':
      return {
        title: 'Información no cargada',
        body: 'No se pudo cargar su asistencia. Revise su conexión y vuelva a intentar.',
      }
    case 'unauthenticated':
      return {
        title: 'Su sesión venció',
        body: 'Inicie sesión de nuevo para consultar su asistencia.',
      }
    default:
      return {
        title: 'Información no cargada',
        body: 'No se pudo cargar su asistencia en este momento. Intente de nuevo en unos minutos.',
      }
  }
}
