import { CalendarX } from 'lucide-react'
import { useCallback, useMemo, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult, Failure } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { useWorkspace } from '@/app/workspaceContext'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { EmptyState } from '@/components/molecules/EmptyState'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { usePageTitle } from '@/pages/usePageTitle'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { listarAsistenciasDeEstudiante, type RegistroAsistenciaResponse } from './api'
import { AttendanceStateBadge } from './AttendanceStateBadge'
import { AttendanceSummary } from './AttendanceSummary'
import { studentFailureTexts } from './copy'
import {
  daysAgoInputValue,
  formatServerDate,
  formatServerDateTime,
  isDateRangeValid,
  SERVER_TIME_ZONE_LABEL,
  todayInputValue,
} from './format'

function StudentRecord({ record }: { record: RegistroAsistenciaResponse }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="min-w-0">
        <p className="font-semibold">{formatServerDate(record.registradaEn)}</p>
        <p className="text-sm text-ink-soft">
          Registrada el {formatServerDateTime(record.registradaEn)} ({SERVER_TIME_ZONE_LABEL}).
        </p>
      </div>
      <AttendanceStateBadge estado={record.estado} />
    </li>
  )
}

interface ExtraPages {
  loaded: boolean
  records: RegistroAsistenciaResponse[]
  cursor: string
}

interface StudentPage {
  desde: string
  hasta: string
  page: {
    registros: RegistroAsistenciaResponse[]
    siguientePagina: string
  }
}

const NO_EXTRA_PAGES: ExtraPages = { loaded: false, records: [], cursor: '' }

export function StudentAttendance() {
  usePageTitle('Asistencia')
  const api = useApi()
  const { claims } = useWorkspace()
  const studentId = claims.sub
  const [range, setRange] = useState(() => ({
    desde: daysAgoInputValue(30),
    hasta: todayInputValue(),
  }))
  const [desde, setDesde] = useState(range.desde)
  const [hasta, setHasta] = useState(range.hasta)
  const [rangeError, setRangeError] = useState<string>()
  const [more, setMore] = useState<ExtraPages>(NO_EXTRA_PAGES)
  const [moreLoading, setMoreLoading] = useState(false)
  const [moreFailure, setMoreFailure] = useState<Failure | null>(null)

  const load = useCallback(async (): Promise<ApiResult<StudentPage>> => {
    const answer = await listarAsistenciasDeEstudiante(api, studentId, range.desde, range.hasta)
    if (!answer.ok) return answer
    return {
      ok: true,
      status: answer.status,
      data: { desde: range.desde, hasta: range.hasta, page: answer.data },
    }
  }, [api, studentId, range.desde, range.hasta])
  const { result, reload } = useQuery(load)
  const first =
    result?.ok && result.data.desde === range.desde && result.data.hasta === range.hasta
      ? result.data.page
      : null
  const nextCursor = more.loaded ? more.cursor : first?.siguientePagina ?? ''

  const records = useMemo(
    () => [...(first?.registros ?? []), ...more.records],
    [first, more.records],
  )
  const states = useMemo(() => records.map((record) => record.estado), [records])

  const retryFirstPage = () => {
    setMore(NO_EXTRA_PAGES)
    setMoreFailure(null)
    reload()
  }

  const applyRange = (event: FormEvent) => {
    event.preventDefault()
    if (!isDateRangeValid(desde, hasta)) {
      setRangeError('Escriba un período válido: la fecha inicial no puede ser posterior a la final.')
      return
    }
    setRangeError(undefined)
    setMore(NO_EXTRA_PAGES)
    setMoreFailure(null)
    if (desde === range.desde && hasta === range.hasta) {
      reload()
      return
    }
    setRange({ desde, hasta })
  }

  const loadMore = async () => {
    if (!nextCursor || moreLoading) return
    setMoreLoading(true)
    setMoreFailure(null)
    const answer = await listarAsistenciasDeEstudiante(
      api,
      studentId,
      range.desde,
      range.hasta,
      nextCursor,
    )
    setMoreLoading(false)
    if (!answer.ok) {
      setMoreFailure(answer.failure)
      return
    }
    setMore((current) => ({
      loaded: true,
      records: [...(current.loaded ? current.records : []), ...answer.data.registros],
      cursor: answer.data.siguientePagina,
    }))
  }

  return (
    <>
      <PageHeader
        title="Asistencia"
        lead="Consulte sus propios registros de asistencia en el período que elija. El servicio decide qué registros puede ver."
      />
      <Card className="p-6">
        <form noValidate onSubmit={applyRange} className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="sm:max-w-xs sm:flex-1">
            <TextField
              type="date"
              label="Desde"
              value={desde}
              onChange={(event) => setDesde(event.target.value)}
              required
            />
          </div>
          <div className="sm:max-w-xs sm:flex-1">
            <TextField
              type="date"
              label="Hasta"
              value={hasta}
              onChange={(event) => setHasta(event.target.value)}
              error={rangeError}
              required
            />
          </div>
          <div>
            <Button type="submit">Consultar</Button>
          </div>
        </form>
        <p className="mt-4 text-sm text-ink-soft">
          El período filtra las clases. Cada registro muestra la fecha y hora en que lo guardó el
          servidor, en {SERVER_TIME_ZONE_LABEL}; el navegador no calcula esa hora.
        </p>
      </Card>

      {!first && (!result || result.ok) && <LoadingBlock label="Cargando su asistencia…" />}
      {result && !result.ok && (
        <FailureNotice
          failure={result.failure}
          {...studentFailureTexts(result.failure)}
          onRetry={retryFirstPage}
        />
      )}

      {first && (
        <section aria-labelledby="student-attendance-title" className="flex flex-col gap-3">
          <h2 id="student-attendance-title" className="text-xl font-bold">
            Sus registros
          </h2>
          {records.length === 0 ? (
            <Card>
              <EmptyState icon={CalendarX} title="No hay registros de asistencia en este período.">
                Si cree que falta una clase, consulte con su docente.
              </EmptyState>
            </Card>
          ) : (
            <>
              <AttendanceSummary states={states} />
              <Card className="p-5">
                <p className="text-sm text-ink-soft">
                  {records.length} {records.length === 1 ? 'registro' : 'registros'} en el período
                  consultado.
                </p>
                <ul className="mt-2 divide-y divide-line">
                  {records.map((record) => (
                    <StudentRecord key={record.id} record={record} />
                  ))}
                </ul>
              </Card>
            </>
          )}
        </section>
      )}

      {moreFailure && (
        <FailureNotice
          failure={moreFailure}
          {...studentFailureTexts(moreFailure)}
          onRetry={() => void loadMore()}
          retryLabel="Reintentar carga"
        />
      )}
      {first && nextCursor !== '' && (
        <div>
          <Button variant="secondary" busy={moreLoading} onClick={() => void loadMore()}>
            {moreLoading ? 'Cargando…' : 'Cargar más'}
          </Button>
        </div>
      )}
      {more.loaded && nextCursor === '' && records.length > 0 && (
        <Alert tone="info" title="No hay más registros">
          <p>Ya se muestran todos los registros disponibles para este período.</p>
        </Alert>
      )}
    </>
  )
}
