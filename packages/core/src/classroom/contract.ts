// Read-only types of the AUL facade of module C, written from
// libs/contracts/openapi/classroom-service.yaml (OpenAPI 3.1). They have the same shape as the
// web contract so both clients consume the same service.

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

export interface Aula {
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

export interface MiembroAula {
  aulaId: string
  usuarioId: string
  rol: RolMiembro
  estado: EstadoMiembro
  nombreVisible?: string | null
  unidoEn: string
  retiradoEn?: string | null
}

export interface Anuncio {
  id: string
  aulaId: string
  autorId: string
  titulo: string
  contenido: string
  fijado: boolean
  publicadoEn: string
  actualizadoEn: string
}

export interface RegistroAsistencia {
  id: string
  sesionId: string
  estudianteId: string
  estado: EstadoAsistencia
  registradaEn: string
  version: number
  dispositivoRegistradoEn?: string | null
  dispositivoOffsetMinutos?: number | null
}

export interface PaseDeListaDetalle {
  id: string
  aulaId: string
  fecha: string
  estado: EstadoPaseDeLista
  abiertaEn: string
  cerradaEn: string | null
  registros: RegistroAsistencia[]
}

export interface PaginaAsistencias {
  registros: RegistroAsistencia[]
  siguientePagina: string
}
