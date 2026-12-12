// Written by hand from libs/contracts/openapi/classroom-service.yaml of
// mentorapredict-services, branch feat/MPC-421-aul-classrooms-members-outbox. It has the
// same shape as the output of openapi-typescript, so it can be replaced with the generated types.

export type EstadoAula = 'ACTIVA' | 'ARCHIVADA'
export type RolMiembro = 'DOCENTE' | 'ESTUDIANTE'
export type EstadoMiembro = 'ACTIVO' | 'RETIRADO'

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
