// Written by hand from libs/contracts/openapi/classroom-service.yaml of
// mentorapredict-services (module C AUL facade, MPC-421/MPC-425). It has the same shape as the
// output of openapi-typescript, so it can be replaced with the generated types.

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
