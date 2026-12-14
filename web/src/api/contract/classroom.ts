// Written by hand from libs/contracts/openapi/classroom-service.yaml of
// mentorapredict-services (module C AUL facade, MPC-421/MPC-425/MPC-426). It has the same shape as
// the output of openapi-typescript, so it can be replaced with the generated types.

export type EstadoAula = 'ACTIVA' | 'ARCHIVADA'
export type RolMiembro = 'DOCENTE' | 'ESTUDIANTE'
export type EstadoMiembro = 'ACTIVO' | 'RETIRADO'
export type EstadoAsistencia =
  | 'PRESENTE'
  | 'ATRASO'
  | 'FALTA_JUSTIFICADA'
  | 'FALTA_INJUSTIFICADA'
  | 'PERMISO'
export type EstadoPaseDeLista = 'ABIERTA' | 'CERRADA'
export type EstadoResultadoSincronizacion = 'CREATED' | 'ALREADY_RECORDED' | 'CONFLICT'

export interface ItemSincronizacionRequestSchema {
  registroClienteId: string
  estudianteId: string
  estado: EstadoAsistencia
  dispositivoRegistradoEn?: string | null
  dispositivoOffsetMinutos?: number | null
}

export interface RegistrarPaseDeListaRequestSchema {
  aulaId: string
  fecha: string
  items: ItemSincronizacionRequestSchema[]
}

export interface ResultadoSincronizacionSchema {
  estudianteId: string
  registroId?: string | null
  estado: EstadoResultadoSincronizacion
}

export interface PaseRegistradoResponseSchema {
  id: string
  aulaId: string
  fecha: string
  estado: EstadoPaseDeLista
  abiertaEn: string
  cerradaEn: string | null
  replayed: boolean
  resultados: ResultadoSincronizacionSchema[]
}

export interface RegistroAsistenciaResponseSchema {
  id: string
  sesionId: string
  estudianteId: string
  estado: EstadoAsistencia
  registradaEn: string
  version: number
  dispositivoRegistradoEn?: string | null
  dispositivoOffsetMinutos?: number | null
}

export interface PaseDeListaDetalleResponseSchema {
  id: string
  aulaId: string
  fecha: string
  estado: EstadoPaseDeLista
  abiertaEn: string
  cerradaEn: string | null
  registros: RegistroAsistenciaResponseSchema[]
}

export interface PaginaAsistenciasResponseSchema {
  registros: RegistroAsistenciaResponseSchema[]
  siguientePagina: string
}

export interface components {
  schemas: {
    CrearAulaRequest: {
      anioLectivo: number
      paraleloId: string
      asignaturaId: string
      docenteId?: string | null
      nombre: string
      codigo: string
    }
    AulaResponse: {
      id: string
      anioLectivo: number
      paraleloId: string
      asignaturaId: string
      docenteId: string
      nombre: string
      codigo: string
      estado: EstadoAula
      creadaEn: string
      actualizadaEn: string
    }
    MatricularEstudianteRequest: {
      estudianteId: string
      nombreVisible?: string | null
    }
    MiembroAulaResponse: {
      aulaId: string
      usuarioId: string
      rol: RolMiembro
      estado: EstadoMiembro
      nombreVisible?: string | null
      unidoEn: string
      retiradoEn?: string | null
    }
    PublicarAnuncioRequest: {
      titulo: string
      contenido: string
      fijado?: boolean
    }
    AnuncioResponse: {
      id: string
      aulaId: string
      autorId: string
      titulo: string
      contenido: string
      fijado: boolean
      publicadoEn: string
      actualizadoEn: string
    }
    ItemSincronizacionRequest: ItemSincronizacionRequestSchema
    RegistrarPaseDeListaRequest: RegistrarPaseDeListaRequestSchema
    ResultadoSincronizacion: ResultadoSincronizacionSchema
    PaseRegistradoResponse: PaseRegistradoResponseSchema
    RegistroAsistenciaResponse: RegistroAsistenciaResponseSchema
    PaseDeListaDetalleResponse: PaseDeListaDetalleResponseSchema
    PaginaAsistenciasResponse: PaginaAsistenciasResponseSchema
    Problem: {
      type?: string
      title?: string
      status?: number
      detail?: string
      instance?: string
      code?: string
    }
  }
}
