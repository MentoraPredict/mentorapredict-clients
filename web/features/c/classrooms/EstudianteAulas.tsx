import { useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { usePageTitle } from '@/pages/usePageTitle'
import { isUuid } from './validation'

/** Students can open a classroom they belong to, but the service does not list them yet. */
export function EstudianteAulas() {
  usePageTitle('Mis aulas')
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
    <>
      <PageHeader
        title="Mis aulas"
        lead="Consulte el aula que le compartió su docente y revise sus compañeros."
      />
      <Alert tone="info" title="La lista de sus aulas todavía no está disponible">
        <p>
          El servicio aún no permite que un estudiante consulte todas sus aulas. Mientras tanto, puede
          abrir una con el identificador que le compartieron.
        </p>
      </Alert>
      <Card className="max-w-2xl p-6">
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
    </>
  )
}
