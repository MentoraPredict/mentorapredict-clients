import { useCallback, useState } from 'react'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { Card } from '@/components/atoms/Card'
import { PageHeader } from '@/components/molecules/PageHeader'
import { SelectField } from '@/components/molecules/SelectField'
import { usePageTitle } from '@/pages/usePageTitle'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { listarAulas, type Aula } from '../classrooms/api'
import { moduleFailureTexts } from '../failures'
import { RollCallPanel } from './RollCallPanel'

interface ClassroomsProps {
  aulas: Aula[]
  value: string
  chosen: boolean
  onChange: (aulaId: string) => void
}

/** The list to choose from, or why there is nothing to choose. */
function Classrooms({ aulas, value, chosen, onChange }: ClassroomsProps) {
  if (aulas.length === 0) {
    return (
      <Card className="p-6 text-ink-soft">
        No tiene aulas activas para pasar lista. Cuando la institución le asigne un aula, aparecerá aquí.
      </Card>
    )
  }
  return (
    <>
      <Card className="p-6">
        <SelectField
          label="Aula"
          hint="Solo aparecen las aulas activas que tiene asignadas."
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Seleccione un aula</option>
          {aulas.map((aula) => (
            <option key={aula.id} value={aula.id}>
              {aula.nombre} · {aula.codigo}
            </option>
          ))}
        </SelectField>
      </Card>
      {!chosen && (
        <Card className="p-6 text-ink-soft">
          Elija un aula para cargar a sus estudiantes y registrar la asistencia.
        </Card>
      )}
    </>
  )
}

export function TeacherAttendance() {
  usePageTitle('Asistencia')
  const api = useApi()
  const load = useCallback(() => listarAulas(api), [api])
  const { result, reload } = useQuery(load)
  const [aulaId, setAulaId] = useState('')
  const aulas = result?.ok
    ? result.data
        .filter((aula) => aula.estado === 'ACTIVA')
        .sort((left, right) => left.nombre.localeCompare(right.nombre, 'es'))
    : []
  const selected = aulas.find((aula) => aula.id === aulaId) ?? null
  const failureTexts = result && !result.ok ? moduleFailureTexts(result.failure) : {}

  return (
    <>
      <PageHeader
        title="Asistencia"
        lead="Seleccione un aula y la fecha, revise a sus estudiantes y guarde el pase de lista."
      />
      {!result && <LoadingBlock label="Cargando sus aulas…" />}
      {result && !result.ok && (
        <FailureNotice
          failure={result.failure}
          title={failureTexts.title ?? 'No se pudieron cargar sus aulas'}
          body={
            failureTexts.body ??
            'Revise su conexión y vuelva a intentar. Sin la lista de aulas no se puede elegir dónde pasar lista.'
          }
          onRetry={reload}
        />
      )}
      {result?.ok && <Classrooms aulas={aulas} value={aulaId} chosen={selected !== null} onChange={setAulaId} />}
      {selected && <RollCallPanel key={selected.id} aula={selected} />}
    </>
  )
}
