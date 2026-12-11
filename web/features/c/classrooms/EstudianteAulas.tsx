import { useCallback, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { usePageTitle } from '@/pages/usePageTitle'
import { listarAulas } from './api'
import { AulaCard } from './AulaCard'
import { FailureNotice } from './FailureNotice'
import { LoadingBlock } from './LoadingBlock'
import { isUuid } from './validation'

/** Opens a classroom whose link the teacher shared, for when the list is not available. */
function OpenByCode() {
  const navigate = useNavigate()
  const [aulaId, setAulaId] = useState('')
  const [error, setError] = useState<string>()
  const input = useRef<HTMLInputElement>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = aulaId.trim()
    if (!isUuid(value)) {
      setError('Escriba el identificador del aula con formato UUID.')
      return input.current?.focus()
    }
    setError(undefined)
    void navigate(value)
  }

  return (
    <Card className="max-w-2xl p-6">
      <h2 className="mb-2 text-lg font-bold">Abrir un aula con su enlace</h2>
      <p className="mb-4 text-sm text-ink-soft">
        Use el código UUID que aparece en el enlace del aula que le compartió su docente.
      </p>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <TextField
          ref={input}
          label="Identificador del aula"
          hint="El código UUID que aparece en el enlace del aula."
          error={error}
          value={aulaId}
          onChange={(event) => setAulaId(event.target.value)}
          autoComplete="off"
          required
        />
        <div>
          <Button type="submit">Abrir aula</Button>
        </div>
      </form>
    </Card>
  )
}

/** A student only sees the classrooms where the service says they are a member. */
export function EstudianteAulas() {
  usePageTitle('Mis aulas')
  const api = useApi()
  const load = useCallback(() => listarAulas(api), [api])
  const { result, reload } = useQuery(load)
  const forbidden = result && !result.ok && result.failure === 'forbidden'

  return (
    <>
      <PageHeader
        title="Mis aulas"
        lead="Consulte las aulas en las que está matriculado, sus compañeros y sus anuncios."
      />
      {!result && <LoadingBlock label="Cargando sus aulas…" />}
      {result && !result.ok && !forbidden && (
        <FailureNotice failure={result.failure} onRetry={reload} />
      )}
      {forbidden && (
        <Alert tone="info" title="El servicio no entregó la lista de sus aulas">
          <p>
            La consulta de aulas para estudiantes todavía no está habilitada. Mientras tanto, puede
            abrir un aula con el identificador que le compartió su docente.
          </p>
        </Alert>
      )}
      {result?.ok && (
        <section aria-labelledby="estudiante-aulas-title" className="flex flex-col gap-3">
          <h2 id="estudiante-aulas-title" className="text-xl font-bold">
            Aulas en las que está matriculado
          </h2>
          {result.data.length === 0 ? (
            <Card className="p-6 text-ink-soft">
              Aún no está matriculado en ninguna aula. Si su docente le compartió un enlace, ábralo
              directamente.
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
      {forbidden && <OpenByCode />}
    </>
  )
}
