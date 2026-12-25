import { useRef, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult, Failure } from '@/api/client'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { TextField } from '@/components/molecules/TextField'
import { crearAula, type Aula, type CrearAulaRequest } from './api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { moduleActionFailureTexts } from '../failures'
import { isSchoolYear, isUuid } from './validation'

interface Errors {
  anioLectivo?: string
  paraleloId?: string
  asignaturaId?: string
  nombre?: string
  codigo?: string
}

function failureTexts(failure: Failure) {
  switch (failure) {
    case 'forbidden':
      return {
        title: 'No puede crear esta aula',
        body: 'Solo el docente titular o un administrador de la institución puede crearla.',
      }
    case 'conflict':
      return {
        title: 'El aula no se creó',
        body: 'Ya existe un aula con ese año, paralelo y asignatura, o la clave de reintento ya se usó con otros datos.',
      }
    case 'invalid':
      return {
        title: 'Revise los datos del aula',
        body: 'El servicio rechazó el año lectivo, los identificadores o el nombre y el código.',
      }
    case 'unavailable':
      return {
        title: 'No se confirmó la creación',
        body: 'Puede reintentar con el mismo formulario: la clave de la solicitud evita crear un aula duplicada.',
      }
    default:
      return moduleActionFailureTexts(failure)
  }
}

export function CrearAulaForm({ onCreated }: { onCreated: (aula: Aula) => void }) {
  const api = useApi()
  const currentYear = new Date().getFullYear()
  const [anioLectivo, setAnioLectivo] = useState(String(currentYear))
  const [paraleloId, setParaleloId] = useState('')
  const [asignaturaId, setAsignaturaId] = useState('')
  const [nombre, setNombre] = useState('')
  const [codigo, setCodigo] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<ApiResult<Aula> | null>(null)
  const yearRef = useRef<HTMLInputElement>(null)
  const parallelRef = useRef<HTMLInputElement>(null)
  const subjectRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const codeRef = useRef<HTMLInputElement>(null)
  // The key survives a failed request, so a retry returns the first classroom instead of a second.
  const key = useRef<string | null>(null)

  const validate = (): { errors: Errors; request?: CrearAulaRequest } => {
    const next: Errors = {}
    if (!isSchoolYear(anioLectivo)) next.anioLectivo = 'Escriba un año entre 2000 y 2100.'
    if (!isUuid(paraleloId)) next.paraleloId = 'Escriba el identificador del paralelo con formato UUID.'
    if (!isUuid(asignaturaId)) next.asignaturaId = 'Escriba el identificador de la asignatura con formato UUID.'
    if (!nombre.trim()) next.nombre = 'Escriba el nombre del aula.'
    if (!codigo.trim()) next.codigo = 'Escriba el código del aula.'
    if (Object.keys(next).length > 0) return { errors: next }
    return {
      errors: next,
      request: {
        anioLectivo: Number(anioLectivo),
        paraleloId: paraleloId.trim(),
        asignaturaId: asignaturaId.trim(),
        nombre: nombre.trim(),
        codigo: codigo.trim(),
      },
    }
  }

  const focusFirstError = (next: Errors) => {
    if (next.anioLectivo) return yearRef.current?.focus()
    if (next.paraleloId) return parallelRef.current?.focus()
    if (next.asignaturaId) return subjectRef.current?.focus()
    if (next.nombre) return nameRef.current?.focus()
    if (next.codigo) return codeRef.current?.focus()
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (sending) return
    const { errors: next, request } = validate()
    setErrors(next)
    if (!request) return focusFirstError(next)

    const idempotencyKey = (key.current ??= crypto.randomUUID())
    setSending(true)
    setResult(null)
    const answer = await crearAula(api, request, idempotencyKey)
    setSending(false)
    setResult(answer)
    if (!answer.ok) return

    key.current = null
    setParaleloId('')
    setAsignaturaId('')
    setNombre('')
    setCodigo('')
    onCreated(answer.data)
  }

  return (
    <Card className="p-6">
      <h2 className="mb-4 text-xl font-bold">Nueva aula</h2>
      <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            ref={yearRef}
            label="Año lectivo"
            hint="Entre 2000 y 2100."
            error={errors.anioLectivo}
            type="number"
            inputMode="numeric"
            min={2000}
            max={2100}
            value={anioLectivo}
            onChange={(event) => setAnioLectivo(event.target.value)}
            readOnly={sending}
            required
          />
          <TextField
            ref={parallelRef}
            label="Paralelo"
            hint="Identificador UUID del paralelo."
            error={errors.paraleloId}
            value={paraleloId}
            onChange={(event) => setParaleloId(event.target.value)}
            readOnly={sending}
            autoComplete="off"
            required
          />
          <TextField
            ref={subjectRef}
            label="Asignatura"
            hint="Identificador UUID de la asignatura."
            error={errors.asignaturaId}
            value={asignaturaId}
            onChange={(event) => setAsignaturaId(event.target.value)}
            readOnly={sending}
            autoComplete="off"
            required
          />
          <TextField
            ref={nameRef}
            label="Nombre del aula"
            hint="Hasta 200 caracteres, por ejemplo Matemáticas 2A."
            error={errors.nombre}
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            readOnly={sending}
            maxLength={200}
            autoComplete="off"
            required
          />
          <TextField
            ref={codeRef}
            label="Código del aula"
            hint="Hasta 80 caracteres, único dentro de la institución."
            error={errors.codigo}
            value={codigo}
            onChange={(event) => setCodigo(event.target.value)}
            readOnly={sending}
            maxLength={80}
            autoComplete="off"
            required
          />
        </div>

        {result && !result.ok && <FailureNotice failure={result.failure} {...failureTexts(result.failure)} />}

        <div>
          <Button type="submit" busy={sending}>
            {sending ? 'Creando…' : 'Crear aula'}
          </Button>
        </div>
      </form>
    </Card>
  )
}
