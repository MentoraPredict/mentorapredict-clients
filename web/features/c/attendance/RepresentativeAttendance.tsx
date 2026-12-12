import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { usePageTitle } from '@/pages/usePageTitle'

export function RepresentativeAttendance() {
  usePageTitle('Asistencia')
  return (
    <>
      <PageHeader
        title="Asistencia"
        lead="Consulte la asistencia de los estudiantes que tiene a cargo. El servicio autoriza qué estudiantes puede ver."
      />
      <Alert tone="info" title="La consulta para representantes aún no está disponible">
        <p>
          El servicio de aulas todavía no publica la lista de estudiantes vinculados a un
          representante. Por eso esta pantalla no muestra nombres ni registros que no podamos
          confirmar con el servicio.
        </p>
        <p>
          Cuando la institución habilite esa consulta, aquí aparecerá únicamente la asistencia de los
          estudiantes que tenga autorizados.
        </p>
      </Alert>
    </>
  )
}
