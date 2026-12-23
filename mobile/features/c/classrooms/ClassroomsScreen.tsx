import { listarAulas, type Aula } from '@mentorapredict/core/classroom/api'
import { useRouter, type Href } from 'expo-router'
import { useCallback, useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { colors, font } from '@/theme/tokens'
import { useApi, useSession } from '@/workspace/SessionContext'
import { useLoad } from '../shared/useLoad'
import { Waiting } from '../shared/Waiting'
import { AulaCard } from './AulaCard'
import { classroomIdFrom, isSchoolYear } from './validation'

const sortedByName = (aulas: readonly Aula[]) => [...aulas].sort((left, right) => left.nombre.localeCompare(right.nombre, 'es'))

function Enrolled({ aulas }: { aulas: Aula[] }) {
  return (
    <>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        Aulas en las que está matriculado
      </Text>
      {aulas.length === 0 ? (
        <Alert
          tone="info"
          title="Aún no está matriculado en ninguna aula."
          body="Si su docente le compartió un enlace, ábralo directamente."
        />
      ) : (
        sortedByName(aulas).map((aula) => <AulaCard key={aula.id} aula={aula} />)
      )}
    </>
  )
}

/** Opens a classroom whose link the teacher shared, for when the list is not available. */
function OpenByLink() {
  const router = useRouter()
  const [value, setValue] = useState('')
  const [error, setError] = useState<string>()

  const submit = () => {
    const aulaId = classroomIdFrom(value)
    if (!aulaId) {
      setError('Pegue el enlace del aula o escriba su identificador UUID.')
      return
    }
    setError(undefined)
    router.push(`/aulas/${aulaId}` as Href)
  }

  return (
    <Card>
      <Text style={styles.cardTitle} accessibilityRole="header">
        Abrir un aula con su enlace
      </Text>
      <Text style={styles.paragraph}>
        Pegue el enlace completo que le compartió su docente; también puede escribir solo el identificador del aula.
      </Text>
      <TextField
        label="Enlace o identificador del aula"
        hint="Por ejemplo, https://…/aulas/11111111-1111-4111-8111-111111111111"
        error={error}
        value={value}
        onChangeText={setValue}
        onSubmitEditing={submit}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Button label="Abrir aula" onPress={submit} />
    </Card>
  )
}

/** A student only sees the classrooms where the service says they are a member. */
function StudentClassrooms() {
  const api = useApi()
  const load = useCallback(() => listarAulas(api), [api])
  const { result, reload } = useLoad(load)
  const forbidden = result && !result.ok && result.failure === 'forbidden'

  return (
    <>
      <PageHeader
        title="Mis aulas"
        lead="Consulte las aulas en las que está matriculado, sus compañeros y sus anuncios."
      />
      {!result && <Waiting label="Cargando sus aulas…" />}
      {result && !result.ok && !forbidden && <FailureNotice failure={result.failure} onRetry={reload} />}
      {forbidden && (
        <Alert
          tone="info"
          title="La lista de sus aulas aún no está disponible"
          body="El servicio de aulas todavía no permite que un estudiante consulte todas sus aulas. No es un problema de sus datos: cuando esté habilitado, aquí aparecerán las aulas en las que esté matriculado. Mientras tanto, abra el aula con el enlace que le compartió su docente."
        />
      )}
      {result?.ok && <Enrolled aulas={result.data} />}
      {forbidden && <OpenByLink />}
    </>
  )
}

interface YearFilterProps {
  value: string
  error: string | undefined
  onChange: (value: string) => void
  onFilter: () => void
  onShowAll: () => void
}

function YearFilter({ value, error, onChange, onFilter, onShowAll }: YearFilterProps) {
  return (
    <Card>
      <TextField
        label="Filtrar por año lectivo"
        hint="Déjelo vacío para ver todos los años."
        error={error}
        keyboardType="number-pad"
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onFilter}
      />
      <Button variant="secondary" label="Filtrar" onPress={onFilter} />
      <Button variant="secondary" label="Ver todos" onPress={onShowAll} />
    </Card>
  )
}

function ClassroomList({ year }: { year: number | undefined }) {
  const api = useApi()
  const load = useCallback(() => listarAulas(api, year), [api, year])
  const { result, reload } = useLoad(load)

  return (
    <>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {year === undefined ? 'Todas las aulas' : `Aulas del año ${year}`}
      </Text>
      {!result && <Waiting label="Cargando las aulas…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok &&
        (result.data.length === 0 ? (
          <Alert
            tone="info"
            title={year === undefined ? 'Aún no hay aulas registradas.' : 'No hay aulas en ese año lectivo.'}
            body={
              year === undefined
                ? 'Las aulas que tenga asignadas aparecerán aquí. Puede matricular estudiantes y publicar anuncios desde la web.'
                : 'Pruebe con otro año lectivo o pulse «Ver todos».'
            }
          />
        ) : (
          sortedByName(result.data).map((aula) => <AulaCard key={aula.id} aula={aula} />)
        ))}
    </>
  )
}

/** Teachers and administrators read the classrooms of the institution; mobile does not create or close them. */
function TeacherClassrooms() {
  const [year, setYear] = useState<number>()
  const [input, setInput] = useState('')
  const [error, setError] = useState<string>()

  const filter = () => {
    const clean = input.trim()
    if (!clean) {
      setError(undefined)
      setYear(undefined)
      return
    }
    if (!isSchoolYear(clean)) {
      setError('Escriba un año entre 2000 y 2100.')
      return
    }
    setError(undefined)
    setYear(Number(clean))
  }

  const showAll = () => {
    setInput('')
    setError(undefined)
    setYear(undefined)
  }

  return (
    <>
      <PageHeader
        title="Mis aulas"
        lead="Consulte las aulas de sus asignaturas, sus estudiantes y sus anuncios."
      />
      <Alert
        tone="info"
        title="Solo consulta en el teléfono"
        body="Para crear o cerrar aulas, matricular estudiantes o publicar anuncios use la web."
      />
      <YearFilter value={input} error={error} onChange={setInput} onFilter={filter} onShowAll={showAll} />
      <ClassroomList key={year ?? 'all'} year={year} />
    </>
  )
}

/** The section is shared with students, who see the classrooms where they are members. */
export function ClassroomsScreen() {
  const { role } = useSession()
  return role === 'EST' ? <StudentClassrooms /> : <TeacherClassrooms />
}

const styles = StyleSheet.create({
  sectionTitle: { color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  cardTitle: { color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  paragraph: { color: colors.inkSoft, fontSize: font.body },
})
