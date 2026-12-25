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
import { listarAulas, type Aula } from './api'
import { AulaCard } from './AulaCard'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { moduleFailureTexts } from '../failures'
import { classroomIdFrom } from './validation'

/** Opens a classroom whose link the teacher shared, for when the list is not available. */
function OpenByLink() {
  const navigate = useNavigate()
  const [value, setValue] = useState('')
  const [error, setError] = useState<string>()
  const input = useRef<HTMLInputElement>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const aulaId = classroomIdFrom(value)
    if (!aulaId) {
      setError('Pegue el enlace del aula o escriba su identificador UUID.')
      return input.current?.focus()
    }
    setError(undefined)
    void navigate(aulaId)
  }

  return (
    <Card className="max-w-2xl p-6">
      <h2 className="mb-2 text-lg font-bold">Abrir un aula con su enlace</h2>
      <p className="mb-4 text-sm text-ink-soft">
        Pegue el enlace completo que le compartió su docente; también puede escribir solo el
        identificador del aula.
      </p>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <TextField
          ref={input}
          label="Enlace o identificador del aula"
          hint="Por ejemplo, https://…/aulas/11111111-1111-4111-8111-111111111111"
          error={error}
          value={value}
          onChange={(event) => setValue(event.target.value)}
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

function Enrolled({ aulas }: { aulas: Aula[] }) {
  return (
    <section aria-labelledby="estudiante-aulas-title" className="flex flex-col gap-3">
      <h2 id="estudiante-aulas-title" className="text-xl font-bold">
        Aulas en las que está matriculado
      </h2>
      {aulas.length === 0 ? (
        <Card className="p-6 text-ink-soft">
          Aún no está matriculado en ninguna aula. Si su docente le compartió un enlace, ábralo
          directamente.
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {[...aulas]
            .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
            .map((aula) => (
              <AulaCard key={aula.id} aula={aula} />
            ))}
        </ul>
      )}
    </section>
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
        <FailureNotice failure={result.failure} {...moduleFailureTexts(result.failure)} onRetry={reload} />
      )}
      {forbidden && (
        <Alert tone="info" title="La lista de sus aulas aún no está disponible">
          <p>
            El servicio de aulas todavía no permite que un estudiante consulte todas sus aulas. No
            es un problema de sus datos: cuando esté habilitado, aquí aparecerán las aulas en las
            que esté matriculado.
          </p>
          <p>Mientras tanto, abra el aula con el enlace que le compartió su docente.</p>
        </Alert>
      )}
      {result?.ok && <Enrolled aulas={result.data} />}
      {forbidden && <OpenByLink />}
    </>
  )
}
