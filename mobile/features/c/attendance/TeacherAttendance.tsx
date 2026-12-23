import type { ApiResult } from '@mentorapredict/core/api'
import {
  listarAsistenciasDeAula,
  listarAulas,
  listarMiembros,
  obtenerPaseDeLista,
  type Aula,
  type EstadoAsistencia,
  type MiembroAula,
  type PaseDeListaDetalle,
  type RegistroAsistencia,
} from '@mentorapredict/core/classroom/api'
import { useCallback, useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { colors, font, space } from '@/theme/tokens'
import { useApi } from '@/workspace/SessionContext'
import { useLoad } from '../shared/useLoad'
import { AttendanceStateBadge } from './AttendanceStateBadge'
import { AttendanceSummary } from './AttendanceSummary'
import { teacherFailureTexts } from './copy'
import { formatDateOnly, formatServerDateTime, isDateInput, SERVER_TIME_ZONE_LABEL, todayInputValue } from './format'
import { activeStudents, savedStates, studentName } from './roster'

interface RollCallData {
  fecha: string
  members: MiembroAula[]
  session: PaseDeListaDetalle | null
}

function latestSessionId(records: readonly RegistroAsistencia[]) {
  let latest: RegistroAsistencia | undefined
  for (const record of records) {
    if (!latest || record.registradaEn > latest.registradaEn) latest = record
  }
  return latest?.sesionId
}

async function loadRollCall(
  api: ReturnType<typeof useApi>,
  aulaId: string,
  fecha: string,
): Promise<ApiResult<RollCallData>> {
  const [membersAnswer, recordsAnswer] = await Promise.all([
    listarMiembros(api, aulaId),
    listarAsistenciasDeAula(api, aulaId, fecha, fecha),
  ])
  if (!membersAnswer.ok) return membersAnswer
  if (!recordsAnswer.ok) return recordsAnswer

  const members = activeStudents(membersAnswer.data)
  const sessionId = latestSessionId(recordsAnswer.data.registros)
  if (!sessionId) return { ok: true, status: 200, data: { fecha, members, session: null } }

  const detail = await obtenerPaseDeLista(api, sessionId)
  if (!detail.ok) return detail
  return { ok: true, status: 200, data: { fecha, members, session: detail.data } }
}

function SessionDetails({ session }: { session: PaseDeListaDetalle }) {
  return (
    <>
      <Card>
        <View style={styles.rowBetween}>
          <Text style={styles.itemTitle}>Sesión del {formatDateOnly(session.fecha)}</Text>
          <Badge label={session.estado === 'ABIERTA' ? 'Abierta' : 'Cerrada'} />
        </View>
        <Text style={styles.meta}>
          Abierta el {formatServerDateTime(session.abiertaEn)} ({SERVER_TIME_ZONE_LABEL}).
        </Text>
        {session.cerradaEn && (
          <Text style={styles.meta}>
            Cerrada el {formatServerDateTime(session.cerradaEn)} ({SERVER_TIME_ZONE_LABEL}).
          </Text>
        )}
      </Card>
      {session.estado === 'CERRADA' ? (
        <Alert
          tone="info"
          title="La sesión está cerrada"
          body="Los registros se conservan para consulta y no admiten cambios desde esta pantalla."
        />
      ) : (
        <Alert
          tone="info"
          title="La sesión está abierta"
          body="Los estados se muestran como quedaron guardados. Esta pantalla es de solo consulta y no modifica el pase de lista."
        />
      )}
    </>
  )
}

function StudentRow({ member, estado }: { member: MiembroAula; estado: EstadoAsistencia | undefined }) {
  return (
    <View style={styles.studentRow}>
      <Text style={styles.studentName}>{studentName(member)}</Text>
      {estado ? <AttendanceStateBadge estado={estado} /> : <Badge label="Sin registro" />}
    </View>
  )
}

function StudentsSection({ members, records }: { members: MiembroAula[]; records: readonly RegistroAsistencia[] }) {
  const saved = useMemo(() => savedStates([...records]), [records])
  const states = useMemo(() => records.map((record) => record.estado), [records])

  return (
    <>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        Estudiantes
      </Text>
      {records.length > 0 && <AttendanceSummary states={states} />}
      {members.length === 0 ? (
        <Alert
          tone="info"
          title="Este aula aún no tiene estudiantes activos."
          body="Cuando matriculen estudiantes en esta aula, aparecerán aquí."
        />
      ) : (
        <Card>
          <Text style={styles.meta}>{members.length} estudiantes en esta aula.</Text>
          {members.map((member) => (
            <StudentRow key={member.usuarioId} member={member} estado={saved[member.usuarioId]} />
          ))}
        </Card>
      )}
    </>
  )
}

function RollCallResult({ aulaId, fecha }: { aulaId: string; fecha: string }) {
  const api = useApi()
  const load = useCallback(() => loadRollCall(api, aulaId, fecha), [api, aulaId, fecha])
  const { result, reload } = useLoad(load)

  if (!result) {
    return (
      <View accessibilityLiveRegion="polite">
        <Text style={styles.meta}>Cargando la asistencia…</Text>
      </View>
    )
  }
  if (!result.ok) {
    return (
      <FailureNotice
        failure={result.failure}
        {...teacherFailureTexts(result.failure)}
        onRetry={reload}
        retryLabel="Reintentar carga"
      />
    )
  }

  const { members, session } = result.data

  return (
    <>
      {session ? (
        <SessionDetails session={session} />
      ) : (
        <Alert
          tone="info"
          title="No hay pase de lista registrado"
          body="El servicio no tiene registros de asistencia para esta aula en la fecha indicada. El pase de lista se registra desde la web."
        />
      )}
      <StudentsSection members={members} records={session?.registros ?? []} />
    </>
  )
}

/** Read-only consultation of the saved roll call of one classroom and date. Nothing is written here. */
function ClassroomAttendance({ aula }: { aula: Aula }) {
  const [fecha, setFecha] = useState(() => todayInputValue())
  const [error, setError] = useState<string>()
  const [query, setQuery] = useState(() => ({ fecha: fecha, attempt: 0 }))

  const consult = () => {
    const clean = fecha.trim()
    if (!isDateInput(clean)) {
      setError('Escriba una fecha válida con formato AAAA-MM-DD.')
      return
    }
    setError(undefined)
    setQuery((current) =>
      current.fecha === clean ? { fecha: clean, attempt: current.attempt + 1 } : { fecha: clean, attempt: 0 },
    )
  }

  return (
    <>
      <Card>
        <Text style={styles.itemTitle}>{aula.nombre}</Text>
        <Text style={styles.meta}>
          {aula.codigo} · Año lectivo {aula.anioLectivo}
        </Text>
        <TextField
          label="Fecha de la clase"
          hint="Formato AAAA-MM-DD. El servicio registra la hora; esta pantalla no la calcula."
          error={error}
          value={fecha}
          onChangeText={setFecha}
          onSubmitEditing={consult}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Button label="Consultar" onPress={consult} />
      </Card>
      <RollCallResult key={`${aula.id}/${query.fecha}/${query.attempt}`} aulaId={aula.id} fecha={query.fecha} />
    </>
  )
}

/** Teachers and administrators consult the attendance of the active classrooms they can see. */
export function TeacherAttendance() {
  const api = useApi()
  const load = useCallback(() => listarAulas(api), [api])
  const { result, reload } = useLoad(load)
  const [aulaId, setAulaId] = useState('')

  return (
    <>
      <PageHeader
        title="Asistencia"
        lead="Consulte la asistencia registrada de un aula en una fecha. El pase de lista se registra desde la web."
      />
      {!result && (
        <View accessibilityLiveRegion="polite">
          <Text style={styles.meta}>Cargando sus aulas…</Text>
        </View>
      )}
      {result && !result.ok && (
        <FailureNotice
          failure={result.failure}
          title="No se pudieron cargar sus aulas"
          body="Revise su conexión y vuelva a intentar. Sin la lista de aulas no se puede elegir cuál consultar."
          onRetry={reload}
        />
      )}
      {result?.ok && <ClassroomChooser aulas={result.data} aulaId={aulaId} onChoose={setAulaId} />}
    </>
  )
}

function ClassroomChooser({
  aulas,
  aulaId,
  onChoose,
}: {
  aulas: readonly Aula[]
  aulaId: string
  onChoose: (aulaId: string) => void
}) {
  const active = useMemo(
    () =>
      aulas
        .filter((aula) => aula.estado === 'ACTIVA')
        .sort((left, right) => left.nombre.localeCompare(right.nombre, 'es')),
    [aulas],
  )
  const selected = active.find((aula) => aula.id === aulaId) ?? null

  if (active.length === 0) {
    return (
      <Alert
        tone="info"
        title="No tiene aulas activas para consultar."
        body="Cuando la institución le asigne un aula activa, aparecerá aquí."
      />
    )
  }

  return (
    <>
      <Card>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Elija un aula
        </Text>
        <Text style={styles.meta}>Solo aparecen las aulas activas que tiene asignadas.</Text>
        {active.map((aula) => (
          <Button
            key={aula.id}
            variant={aula.id === aulaId ? 'primary' : 'secondary'}
            label={`${aula.nombre} · ${aula.codigo}`}
            onPress={() => onChoose(aula.id)}
          />
        ))}
      </Card>
      {selected ? (
        <ClassroomAttendance key={selected.id} aula={selected} />
      ) : (
        <Alert
          tone="info"
          title="Elija un aula"
          body="Seleccione un aula para consultar la asistencia que quedó registrada en una fecha."
        />
      )}
    </>
  )
}

const styles = StyleSheet.create({
  sectionTitle: { color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  itemTitle: { flexShrink: 1, color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  meta: { color: colors.inkSoft, fontSize: font.small },
  rowBetween: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  studentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    paddingVertical: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  studentName: { flexShrink: 1, color: colors.ink, fontSize: font.body, fontWeight: '600' },
})
