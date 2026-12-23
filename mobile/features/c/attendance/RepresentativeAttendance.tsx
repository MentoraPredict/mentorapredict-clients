import { StyleSheet, Text } from 'react-native'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { colors, font } from '@/theme/tokens'

/** A representative still has no endpoint with the students in their charge: nothing is made up. */
export function RepresentativeAttendance() {
  return (
    <>
      <PageHeader
        title="Asistencia"
        lead="Consulte la asistencia de los estudiantes que tiene a cargo. El servicio autoriza qué estudiantes puede ver."
      />
      <Alert tone="info" title="La consulta para representantes aún no está disponible">
        <Text style={styles.paragraph}>
          El servicio de aulas todavía no publica la lista de estudiantes vinculados a un representante. Por eso esta
          pantalla no muestra nombres ni registros que no podamos confirmar con el servicio.
        </Text>
        <Text style={styles.paragraph}>
          Cuando la institución habilite esa consulta, aquí aparecerá únicamente la asistencia de los estudiantes que
          tenga autorizados.
        </Text>
      </Alert>
    </>
  )
}

const styles = StyleSheet.create({
  paragraph: { color: colors.ink, fontSize: font.body },
})
