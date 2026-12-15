import { useCallback, useMemo, useRef, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult, Failure } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { TextField } from '@/components/molecules/TextField'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { listarMiembros, type Aula, type MiembroAula } from '../classrooms/api'
import {
  listarAsistenciasDeAula,
  obtenerPaseDeLista,
  registrarPaseDeLista,
  type EstadoAsistencia,
  type ItemSincronizacionRequest,
  type PaseDeListaDetalleResponse,
  type PaseRegistradoResponse,
  type RegistroAsistenciaResponse,
} from './api'
import { AttendanceStateRadios } from './AttendanceStateRadios'
import { AttendanceSummary } from './AttendanceSummary'
import { rollCallFailureTexts } from './copy'
import {
  formatDateOnly,
  formatServerDateTime,
  SERVER_TIME_ZONE_LABEL,
  todayInputValue,
} from './format'
import { newClientId } from './ids'
import { activeStudents, savedStates, studentName } from './roster'

interface RollCallData {
  fecha: string
  members: MiembroAula[]
  records: RegistroAsistenciaResponse[]
  session: PaseDeListaDetalleResponse | null
}

interface PendingRollCall {
  signature: string
  key: string
}

function latestSessionId(records: RegistroAsistenciaResponse[]) {
  let latest: RegistroAsistenciaResponse | undefined
  for (const record of records) {
    if (!latest || record.registradaEn > latest.registradaEn) latest = record
  }
  return latest?.sesionId
}

function SessionDetails({ session }: { session: PaseDeListaDetalleResponse }) {
  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Sesión del {formatDateOnly(session.fecha)}</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Abierta el {formatServerDateTime(session.abiertaEn)} ({SERVER_TIME_ZONE_LABEL}).
          </p>
          {session.cerradaEn && (
            <p className="text-sm text-ink-soft">
              Cerrada el {formatServerDateTime(session.cerradaEn)} ({SERVER_TIME_ZONE_LABEL}).
            </p>
          )}
        </div>
        <Badge tone={session.estado === 'ABIERTA' ? 'brand' : 'neutral'}>
          {session.estado === 'ABIERTA' ? 'Abierta' : 'Cerrada'}
        </Badge>
      </div>
    </Card>
  )
}

export function RollCallPanel({ aula }: { aula: Aula }) {
  const api = useApi()
  const [fecha, setFecha] = useState(() => todayInputValue())
  const [draft, setDraft] = useState<Record<string, EstadoAsistencia>>({})
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [outcome, setOutcome] = useState<PaseRegistradoResponse | null>(null)
  const clientIds = useRef<Record<string, string>>({})
  const pending = useRef<PendingRollCall | null>(null)
  const inFlight = useRef(false)

  const load = useCallback(async (): Promise<ApiResult<RollCallData>> => {
    const [membersAnswer, recordsAnswer] = await Promise.all([
      listarMiembros(api, aula.id),
      listarAsistenciasDeAula(api, aula.id, fecha, fecha),
    ])
    if (!membersAnswer.ok) return membersAnswer
    if (!recordsAnswer.ok) return recordsAnswer

    const members = activeStudents(membersAnswer.data)
    const sessionId = latestSessionId(recordsAnswer.data.registros)
    if (!sessionId) {
      return { ok: true, status: 200, data: { fecha, members, records: [], session: null } }
    }

    const detail = await obtenerPaseDeLista(api, sessionId)
    if (!detail.ok) return detail
    return {
      ok: true,
      status: 200,
      data: { fecha, members, records: detail.data.registros, session: detail.data },
    }
  }, [api, aula.id, fecha])

  const { result, reload } = useQuery(load)
  const base = result?.ok && result.data.fecha === fecha ? result.data : null
  const members = useMemo(() => base?.members ?? [], [base])
  const session = base?.session ?? null
  const readOnly = session !== null
  const closed = session?.estado === 'CERRADA'
  const locked = readOnly || outcome !== null
  const saved = useMemo(() => savedStates(base?.records ?? []), [base])

  const stateOf = (studentId: string) =>
    readOnly
      ? saved[studentId] ?? 'PRESENTE'
      : draft[studentId] ?? saved[studentId] ?? 'PRESENTE'

  const states = useMemo(
    () =>
      members.map((member) =>
        readOnly
          ? saved[member.usuarioId] ?? 'PRESENTE'
          : draft[member.usuarioId] ?? saved[member.usuarioId] ?? 'PRESENTE',
      ),
    [draft, members, readOnly, saved],
  )

  const changeDate = (value: string) => {
    setFecha(value)
    setDraft({})
    clientIds.current = {}
    pending.current = null
    setFailure(null)
    setOutcome(null)
  }

  const conflictNames = useMemo(() => {
    if (!outcome) return []
    const names = new Map(members.map((member) => [member.usuarioId, studentName(member)]))
    return outcome.resultados
      .filter((item) => item.estado === 'CONFLICT')
      .map((item) => names.get(item.estudianteId) ?? 'Un estudiante')
  }, [members, outcome])

  const markAllPresent = () => {
    setDraft(Object.fromEntries(members.map((member) => [member.usuarioId, 'PRESENTE'])))
  }

  const setStudentState = (studentId: string, state: EstadoAsistencia) => {
    setDraft((current) => ({ ...current, [studentId]: state }))
  }

  const save = async () => {
    if (inFlight.current || locked || members.length === 0) return
    inFlight.current = true
    const items: ItemSincronizacionRequest[] = members.map((member) => {
      const clientId = clientIds.current[member.usuarioId] ?? newClientId()
      clientIds.current[member.usuarioId] = clientId
      return {
        registroClienteId: clientId,
        estudianteId: member.usuarioId,
        estado: stateOf(member.usuarioId),
      }
    })
    const signature = JSON.stringify({
      aulaId: aula.id,
      fecha,
      items: items.map((item) => ({ estudianteId: item.estudianteId, estado: item.estado })),
    })
    const key =
      pending.current?.signature === signature ? pending.current.key : newClientId()
    pending.current = { signature, key }

    setSubmitting(true)
    setFailure(null)
    setOutcome(null)
    const answer = await registrarPaseDeLista(api, { aulaId: aula.id, fecha, items }, key)
    inFlight.current = false
    setSubmitting(false)
    if (!answer.ok) {
      setFailure(answer.failure)
      return
    }
    pending.current = null
    setOutcome(answer.data)
    reload()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void save()
  }

  return (
    <>
      <Card className="p-6">
        <h2 className="text-xl font-bold">{aula.nombre}</h2>
        <p className="mt-1 text-sm text-ink-soft">
          {aula.codigo} · Año lectivo {aula.anioLectivo}
        </p>
        <div className="mt-5 max-w-xs">
          <TextField
            type="date"
            label="Fecha de la clase"
            hint="El servicio registra la hora de apertura; esta pantalla no la calcula."
            value={fecha}
            onChange={(event) => changeDate(event.target.value)}
            required
          />
        </div>
      </Card>

      {!base && (!result || result.ok) && <LoadingBlock label="Cargando el pase de lista…" />}
      {result && !result.ok && (
        <FailureNotice
          failure={result.failure}
          title="No se pudo cargar el pase de lista"
          body="Revise su conexión y vuelva a intentar. No se mostró ningún estado sin confirmarlo con el servicio."
          onRetry={reload}
        />
      )}

      {session && <SessionDetails session={session} />}
      {closed && (
        <Alert tone="info" title="La sesión está cerrada">
          <p>Los registros se conservan para consulta y no admiten cambios desde esta pantalla.</p>
        </Alert>
      )}
      {session?.estado === 'ABIERTA' && (
        <Alert tone="info" title="Esta fecha ya tiene un pase de lista">
          <p>
            Los estados se muestran como quedaron guardados. El servicio conserva la sesión, pero
            todavía no publica su cierre desde esta aplicación.
          </p>
          <p>
            La corrección de un registro requiere una operación con control de versión que esta
            historia no incluye.
          </p>
        </Alert>
      )}

      {outcome && (
        <Alert
          tone="success"
          focus
          title={
            outcome.replayed ? 'El pase de lista ya estaba registrado' : 'Pase de lista registrado'
          }
        >
          <p>
            {outcome.replayed
              ? 'El servicio devolvió el pase de lista que ya existía; no se creó otra sesión ni se duplicaron los registros.'
              : `Se registraron ${outcome.resultados.length} estudiantes. La hora la asignó el servidor.`}
          </p>
        </Alert>
      )}
      {conflictNames.length > 0 && (
        <Alert tone="warning" title="Algunos estudiantes no se actualizaron">
          <p>
            El servicio conservó el estado anterior de: {conflictNames.join(', ')}. Revise la
            pantalla después de actualizarla.
          </p>
        </Alert>
      )}
      {failure && (
        <FailureNotice
          failure={failure}
          {...rollCallFailureTexts(failure)}
          onRetry={() => void save()}
          retryLabel="Reintentar pase de lista"
        />
      )}

      {base && members.length === 0 && (
        <Card className="p-6 text-ink-soft">
          Este aula aún no tiene estudiantes activos. Matricule estudiantes antes de pasar lista.
        </Card>
      )}

      {base && members.length > 0 && (
        <section aria-labelledby="roll-call-students" className="flex flex-col gap-3">
          <h2 id="roll-call-students" className="text-xl font-bold">
            Estudiantes
          </h2>
          <AttendanceSummary states={states} />
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-soft">
                {members.length} estudiantes en esta aula.
              </p>
              {!locked && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={submitting}
                  onClick={markAllPresent}
                >
                  Marcar todos presentes
                </Button>
              )}
            </div>
            <form noValidate onSubmit={submit} className="mt-4 flex flex-col gap-4">
              <ul className="divide-y divide-line">
                {members.map((member) => (
                  <li key={member.usuarioId} className="py-4">
                    <AttendanceStateRadios
                      studentId={member.usuarioId}
                      name={studentName(member)}
                      value={stateOf(member.usuarioId)}
                      disabled={locked || submitting}
                      onChange={(state) => setStudentState(member.usuarioId, state)}
                    />
                  </li>
                ))}
              </ul>
              {!locked && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-ink-soft">Los estados aún no se han guardado.</p>
                  <Button type="submit" busy={submitting}>
                    {submitting ? 'Guardando…' : 'Guardar pase de lista'}
                  </Button>
                </div>
              )}
            </form>
          </Card>
        </section>
      )}
    </>
  )
}
