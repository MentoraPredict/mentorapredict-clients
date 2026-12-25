import { Users } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult, Failure } from '@/api/client'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { EmptyState } from '@/components/molecules/EmptyState'
import { TextField } from '@/components/molecules/TextField'
import { useToast } from '@/components/molecules/Toast'
import { matricularEstudiante, retirarEstudiante, type Aula, type MiembroAula } from './api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { formatDate, memberName } from './format'
import { moduleActionFailureTexts } from '../failures'
import { isUuid } from './validation'

function memberFailureTexts(failure: Failure) {
  switch (failure) {
    case 'conflict':
      return {
        title: 'El aula está cerrada',
        body: 'Un aula cerrada no admite matrículas ni retiros, pero conserva la consulta.',
      }
    case 'forbidden':
      return {
        title: 'No puede cambiar los estudiantes',
        body: 'Solo el docente titular o un administrador de la institución puede hacerlo.',
      }
    case 'not-found':
      return { title: 'Aula o estudiante no encontrado', body: 'Revise el identificador e intente de nuevo.' }
    case 'invalid':
      return { title: 'Revise los datos', body: 'El identificador del estudiante no tiene el formato esperado.' }
    case 'unavailable':
      return {
        title: 'No se confirmó el cambio',
        body: 'Puede reintentar: matricular o retirar dos veces al mismo estudiante no lo duplica.',
      }
    default:
      return moduleActionFailureTexts(failure)
  }
}

interface EnrollFormProps {
  aulaId: string
  onEnrolled: (miembro: MiembroAula) => void
}

function EnrollForm({ aulaId, onEnrolled }: EnrollFormProps) {
  const api = useApi()
  const toast = useToast()
  const [estudianteId, setEstudianteId] = useState('')
  const [nombreVisible, setNombreVisible] = useState('')
  const [error, setError] = useState<string>()
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<ApiResult<MiembroAula> | null>(null)
  const studentRef = useRef<HTMLInputElement>(null)

  const enroll = async () => {
    if (sending) return
    const value = estudianteId.trim()
    if (!isUuid(value)) {
      setError('Escriba el identificador del estudiante con formato UUID.')
      return studentRef.current?.focus()
    }
    setError(undefined)
    setSending(true)
    setResult(null)
    const answer = await matricularEstudiante(api, aulaId, {
      estudianteId: value,
      nombreVisible: nombreVisible.trim() || null,
    })
    setSending(false)
    setResult(answer)
    if (!answer.ok) return
    setEstudianteId('')
    setNombreVisible('')
    toast({ message: 'Estudiante matriculado' })
    onEnrolled(answer.data)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void enroll()
  }

  return (
    <Card className="p-6">
      <h2 className="mb-4 text-xl font-bold">Matricular estudiante</h2>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            ref={studentRef}
            label="Identificador del estudiante"
            hint="UUID de la persona en el módulo de identidad."
            error={error}
            value={estudianteId}
            onChange={(event) => setEstudianteId(event.target.value)}
            readOnly={sending}
            autoComplete="off"
            required
          />
          <TextField
            label="Nombre visible (opcional)"
            hint="Solo para reconocerlo en el aula; no incluya identificación ni contacto."
            value={nombreVisible}
            onChange={(event) => setNombreVisible(event.target.value)}
            readOnly={sending}
            maxLength={200}
            autoComplete="off"
          />
        </div>
        {result && !result.ok && (
          <FailureNotice
            failure={result.failure}
            {...memberFailureTexts(result.failure)}
            onRetry={() => void enroll()}
          />
        )}
        <div>
          <Button type="submit" busy={sending}>
            {sending ? 'Matriculando…' : 'Matricular estudiante'}
          </Button>
        </div>
      </form>
    </Card>
  )
}

interface MiembrosAulaProps {
  aula: Aula
  miembros: MiembroAula[]
  canManage: boolean
  onEnrolled: (miembro: MiembroAula) => void
  onWithdrawn: (estudianteId: string) => void
}

export function MiembrosAula({ aula, miembros, canManage, onEnrolled, onWithdrawn }: MiembrosAulaProps) {
  const api = useApi()
  const closed = aula.estado === 'ARCHIVADA'
  const [withdrawing, setWithdrawing] = useState<MiembroAula | null>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ApiResult<MiembroAula> | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const withdrawTrigger = useRef<HTMLButtonElement | null>(null)
  const restoreFocus = useRef(false)

  useEffect(() => {
    if (withdrawing || !restoreFocus.current) return
    restoreFocus.current = false
    withdrawTrigger.current?.focus()
  }, [withdrawing])

  const withdraw = async () => {
    if (!withdrawing || busy) return
    setBusy(true)
    setResult(null)
    setNotice(null)
    const answer = await retirarEstudiante(api, aula.id, withdrawing.usuarioId)
    setBusy(false)
    setResult(answer)
    if (!answer.ok) return
    setNotice(`${memberName(withdrawing.nombreVisible)} fue retirado del aula.`)
    onWithdrawn(withdrawing.usuarioId)
    setWithdrawing(null)
  }

  return (
    <>
      {canManage && !closed && <EnrollForm aulaId={aula.id} onEnrolled={onEnrolled} />}
      {closed && (
        <Alert tone="info" title="El aula está cerrada">
          <p>No se pueden matricular ni retirar estudiantes. La lista sigue disponible.</p>
        </Alert>
      )}
      {notice && (
        <Alert tone="success" focus title="Estudiante retirado">
          <p>{notice}</p>
        </Alert>
      )}
      {withdrawing && !closed && (
        <Alert tone="warning" focus title={`Confirme el retiro de “${memberName(withdrawing.nombreVisible)}”`}>
          <p>El estudiante dejará de aparecer en la lista activa del aula.</p>
          {result && !result.ok && (
            <FailureNotice failure={result.failure} {...memberFailureTexts(result.failure)} />
          )}
          <div className="flex flex-wrap gap-3">
            <Button variant="danger" busy={busy} onClick={() => void withdraw()}>
              {busy ? 'Retirando…' : 'Retirar estudiante'}
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => {
                restoreFocus.current = true
                setResult(null)
                setWithdrawing(null)
              }}
            >
              Cancelar
            </Button>
          </div>
        </Alert>
      )}
      <section aria-labelledby="miembros-title" className="flex flex-col gap-3">
        <h2 id="miembros-title" className="text-xl font-bold">
          Estudiantes
        </h2>
        {miembros.length === 0 ? (
          <Card>
            <EmptyState icon={Users} title="Aún no hay estudiantes matriculados.">
              Los estudiantes que se matriculen en esta aula aparecerán aquí.
            </EmptyState>
          </Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {miembros.map((miembro) => (
              <li key={miembro.usuarioId}>
                <Card className="flex flex-wrap items-start justify-between gap-3 p-5">
                  <div className="flex min-w-0 flex-col gap-1">
                    <h3 className="font-semibold">{memberName(miembro.nombreVisible)}</h3>
                    <p className="font-mono text-xs break-all text-ink-soft">{miembro.usuarioId}</p>
                    <p className="text-sm text-ink-soft">Se unió el {formatDate(miembro.unidoEn)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{miembro.rol === 'ESTUDIANTE' ? 'Estudiante' : 'Docente'}</Badge>
                    {miembro.estado === 'RETIRADO' && <Badge>Retirado</Badge>}
                    {canManage && !closed && miembro.estado === 'ACTIVO' && (
                      <Button
                        variant="secondary"
                        aria-label={`Retirar a ${memberName(miembro.nombreVisible)}`}
                        onClick={(event) => {
                          restoreFocus.current = false
                          withdrawTrigger.current = event.currentTarget
                          setResult(null)
                          setNotice(null)
                          setWithdrawing(miembro)
                        }}
                      >
                        Retirar
                      </Button>
                    )}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
