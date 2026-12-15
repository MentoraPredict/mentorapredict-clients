import { School } from 'lucide-react'
import { useCallback, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { useWorkspace } from '@/app/workspaceContext'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { EmptyState } from '@/components/molecules/EmptyState'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { usePageTitle } from '@/pages/usePageTitle'
import { listarAulas, type Aula } from './api'
import { AulaCard } from './AulaCard'
import { CrearAulaForm } from './CrearAulaForm'
import { EstudianteAulas } from './EstudianteAulas'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { isSchoolYear } from './validation'

function YearFilter({ onFilter }: { onFilter: (year: number | undefined) => void }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string>()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!value.trim()) {
      setError(undefined)
      return onFilter(undefined)
    }
    if (!isSchoolYear(value)) {
      setError('Escriba un año entre 2000 y 2100.')
      return
    }
    setError(undefined)
    onFilter(Number(value))
  }

  return (
    <Card className="p-6">
      <form noValidate onSubmit={submit} className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="sm:max-w-xs sm:flex-1">
          <TextField
            label="Filtrar por año lectivo"
            hint="Déjelo vacío para ver todos los años."
            error={error}
            type="number"
            inputMode="numeric"
            min={2000}
            max={2100}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="secondary">
            Filtrar
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setValue('')
              setError(undefined)
              onFilter(undefined)
            }}
          >
            Ver todos
          </Button>
        </div>
      </form>
    </Card>
  )
}

function DocenteAulas() {
  usePageTitle('Mis aulas')
  const api = useApi()
  const [year, setYear] = useState<number>()
  const [created, setCreated] = useState<Aula | null>(null)
  const load = useCallback(() => listarAulas(api, year), [api, year])
  const { result, reload } = useQuery(load)

  const onCreated = (aula: Aula) => {
    setCreated(aula)
    reload()
  }

  return (
    <>
      <PageHeader
        title="Mis aulas"
        lead="Cree y administre las aulas de sus asignaturas, sus estudiantes y su cierre."
      />
      <YearFilter onFilter={setYear} />
      {created && (
        <Alert tone="success" focus title={`Aula “${created.nombre}” creada`}>
          <p>
            {created.codigo} · Año lectivo {created.anioLectivo}. Ábrala para matricular estudiantes.
          </p>
        </Alert>
      )}
      {!result && <LoadingBlock label="Cargando las aulas…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && (
        <section aria-labelledby="aulas-title" className="flex flex-col gap-3">
          <h2 id="aulas-title" className="text-xl font-bold">
            {year === undefined ? 'Todas las aulas' : `Aulas del año ${year}`}
          </h2>
          {result.data.length === 0 ? (
            <Card>
              <EmptyState icon={School} title={year === undefined ? 'Aún no hay aulas registradas.' : 'No hay aulas en ese año lectivo.'}>
                {year === undefined
                  ? 'Las aulas que cree aparecerán aquí. Desde cada una matricula estudiantes y publica anuncios.'
                  : 'Pruebe con otro año lectivo o pulse «Ver todos».'}
              </EmptyState>
            </Card>
          ) : (
            <ul className="flex flex-col gap-3">
              {[...result.data]
                .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
                .map((aula) => (
                  <AulaCard key={aula.id} aula={aula} />
                ))}
            </ul>
          )}
        </section>
      )}
      <CrearAulaForm onCreated={onCreated} />
    </>
  )
}

/** The section is shared with students, who see the classrooms where they are members. */
export function AulasHome() {
  const { activeRole } = useWorkspace()
  return activeRole === 'EST' ? <EstudianteAulas /> : <DocenteAulas />
}
