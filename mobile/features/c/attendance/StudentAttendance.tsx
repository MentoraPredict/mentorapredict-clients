import type { Failure } from '@mentorapredict/core/api'
import { listarAsistenciasDeEstudiante, type RegistroAsistencia } from '@mentorapredict/core/classroom/api'
import { CalendarX } from 'lucide-react-native'
import { useCallback, useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { colors, font, space } from '@/theme/tokens'
import { useApi, useSession } from '@/workspace/SessionContext'
import { LoadMore } from '../shared/LoadMore'
import { useLoad } from '../shared/useLoad'
import { Waiting } from '../shared/Waiting'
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

function StudentRecord({ record }: { record: RegistroAsistencia }) {
  return (
    <View style={styles.record}>
      <View style={styles.recordText}>
        <Text style={styles.recordDate}>{formatServerDate(record.registradaEn)}</Text>
        <Text style={styles.meta}>
          Registrada el {formatServerDateTime(record.registradaEn)} ({SERVER_TIME_ZONE_LABEL}).
        </Text>
      </View>
      <AttendanceStateBadge estado={record.estado} />
    </View>
  )
}

interface ExtraPages {
  records: RegistroAsistencia[]
  cursor: string
}

interface RangeFormProps {
  desde: string
  hasta: string
  error: string | undefined
  onDesde: (value: string) => void
  onHasta: (value: string) => void
  onSubmit: () => void
}

function RangeForm({ desde, hasta, error, onDesde, onHasta, onSubmit }: RangeFormProps) {
  return (
    <Card>
      <TextField
        label="Desde"
        hint="Formato AAAA-MM-DD."
        value={desde}
        onChangeText={onDesde}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TextField
        label="Hasta"
        hint="Formato AAAA-MM-DD."
        error={error}
        value={hasta}
        onChangeText={onHasta}
        onSubmitEditing={onSubmit}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Button label="Consultar" onPress={onSubmit} />
      <Text style={styles.meta}>
        El período filtra las clases. Cada registro muestra la fecha y hora en que lo guardó el servidor, en{' '}
        {SERVER_TIME_ZONE_LABEL}; la aplicación no calcula esa hora.
      </Text>
    </Card>
  )
}

/** One period already asked for. Its state resets when the period changes. */
function PeriodRecords({ studentId, desde, hasta }: { studentId: string; desde: string; hasta: string }) {
  const api = useApi()
  const load = useCallback(
    () => listarAsistenciasDeEstudiante(api, studentId, desde, hasta),
    [api, studentId, desde, hasta],
  )
  const { result, reload } = useLoad(load)
  const [extra, setExtra] = useState<ExtraPages | null>(null)
  const [moreLoading, setMoreLoading] = useState(false)
  const [moreFailure, setMoreFailure] = useState<Failure | null>(null)

  const first = result?.ok ? result.data : null
  const records = useMemo(
    () => [...(first?.registros ?? []), ...(extra?.records ?? [])],
    [first, extra],
  )
  const nextCursor = extra ? extra.cursor : first?.siguientePagina ?? ''
  const states = useMemo(() => records.map((record) => record.estado), [records])

  const retryFirstPage = () => {
    setExtra(null)
    setMoreFailure(null)
    reload()
  }

  const loadMore = async () => {
    if (!nextCursor || moreLoading) return
    setMoreLoading(true)
    setMoreFailure(null)
    const answer = await listarAsistenciasDeEstudiante(api, studentId, desde, hasta, nextCursor)
    setMoreLoading(false)
    if (!answer.ok) {
      setMoreFailure(answer.failure)
      return
    }
    setExtra((current) => ({
      records: [...(current?.records ?? []), ...answer.data.registros],
      cursor: answer.data.siguientePagina,
    }))
  }

  if (!result) return <Waiting label="Cargando su asistencia…" />
  if (!result.ok) {
    return <FailureNotice failure={result.failure} {...studentFailureTexts(result.failure)} onRetry={retryFirstPage} />
  }

  const finished = extra !== null && nextCursor === '' && records.length > 0

  return (
    <>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        Sus registros
      </Text>
      {records.length === 0 ? (
        <Card>
          <View style={styles.emptyRow}>
            <CalendarX size={22} color={colors.inkSoft} />
            <View style={styles.recordText}>
              <Text style={styles.itemTitle}>No hay registros de asistencia en este período.</Text>
              <Text style={styles.meta}>Si cree que falta una clase, consulte con su docente.</Text>
            </View>
          </View>
        </Card>
      ) : (
        <>
          <AttendanceSummary states={states} />
          <Card>
            <Text style={styles.meta}>
              {records.length} {records.length === 1 ? 'registro' : 'registros'} en el período consultado.
            </Text>
            {records.map((record) => (
              <StudentRecord key={record.id} record={record} />
            ))}
          </Card>
        </>
      )}
      <LoadMore
        hasMore={nextCursor !== ''}
        loading={moreLoading}
        failure={moreFailure}
        texts={moreFailure ? studentFailureTexts(moreFailure) : undefined}
        retryLabel="Reintentar carga"
        onPress={() => void loadMore()}
      />
      {finished && (
        <Alert tone="info" title="No hay más registros">
          <Text style={styles.paragraph}>Ya se muestran todos los registros disponibles para este período.</Text>
        </Alert>
      )}
    </>
  )
}

/** A student only reads their own records; the service decides which ones the token may see. */
export function StudentAttendance() {
  const { claims } = useSession()
  const studentId = claims.sub
  const [range, setRange] = useState(() => ({
    desde: daysAgoInputValue(30),
    hasta: todayInputValue(),
  }))
  const [desde, setDesde] = useState(range.desde)
  const [hasta, setHasta] = useState(range.hasta)
  const [rangeError, setRangeError] = useState<string>()
  const [revision, setRevision] = useState(0)

  const applyRange = () => {
    if (!isDateRangeValid(desde, hasta)) {
      setRangeError('Escriba un período válido: la fecha inicial no puede ser posterior a la final.')
      return
    }
    setRangeError(undefined)
    if (desde === range.desde && hasta === range.hasta) {
      setRevision((value) => value + 1)
      return
    }
    setRange({ desde, hasta })
  }

  return (
    <>
      <PageHeader
        title="Asistencia"
        lead="Consulte sus propios registros de asistencia en el período que elija. El servicio decide qué registros puede ver."
      />
      <RangeForm
        desde={desde}
        hasta={hasta}
        error={rangeError}
        onDesde={setDesde}
        onHasta={setHasta}
        onSubmit={applyRange}
      />
      <PeriodRecords
        key={`${range.desde}/${range.hasta}/${revision}`}
        studentId={studentId}
        desde={range.desde}
        hasta={range.hasta}
      />
    </>
  )
}

const styles = StyleSheet.create({
  sectionTitle: { color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  itemTitle: { color: colors.ink, fontSize: font.body, fontWeight: '700' },
  paragraph: { color: colors.ink, fontSize: font.body },
  meta: { color: colors.inkSoft, fontSize: font.small },
  record: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    paddingVertical: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  recordText: { flexShrink: 1, flexGrow: 1, gap: space.xs },
  recordDate: { color: colors.ink, fontSize: font.body, fontWeight: '700' },
  emptyRow: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
})
