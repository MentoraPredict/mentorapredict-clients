import type { Failure } from '@mentorapredict/core/api'

export interface FailureTexts {
  title?: string
  body?: string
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
        title: 'No se pudo cargar su asistencia',
        body: 'Revise su conexión y vuelva a intentar.',
      }
    case 'unauthenticated':
      return {
        title: 'Su sesión venció',
        body: 'Inicie sesión de nuevo para consultar su asistencia.',
      }
    default:
      return {
        title: 'No se pudo cargar su asistencia',
        body: 'El servicio respondió con un error. Vuelva a intentar.',
      }
  }
}

export function teacherFailureTexts(failure: Failure): FailureTexts {
  switch (failure) {
    case 'forbidden':
      return {
        title: 'No puede consultar esta asistencia',
        body: 'Solo el docente asignado al aula puede consultar su asistencia. Si cree que es un error, consulte con la institución.',
      }
    case 'not-found':
      return {
        title: 'El aula ya no está disponible',
        body: 'Actualice la pantalla; si el aula cambió, vuelva a seleccionarla.',
      }
    case 'invalid':
      return {
        title: 'Revise la fecha',
        body: 'El servicio no aceptó la fecha. Escriba una fecha válida con formato AAAA-MM-DD.',
      }
    case 'unavailable':
      return {
        title: 'No se pudo cargar la asistencia',
        body: 'Revise su conexión y vuelva a intentar. No se mostró ningún estado sin confirmarlo con el servicio.',
      }
    case 'unauthenticated':
      return {
        title: 'Su sesión venció',
        body: 'Inicie sesión de nuevo para consultar la asistencia.',
      }
    default:
      return {
        title: 'No se pudo cargar la asistencia',
        body: 'El servicio respondió con un error. Vuelva a intentar.',
      }
  }
}
