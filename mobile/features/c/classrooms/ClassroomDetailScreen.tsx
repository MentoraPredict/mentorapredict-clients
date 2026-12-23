import type { ApiResult } from '@mentorapredict/core/api'
import {
  listarAnuncios,
  listarMiembros,
  obtenerAula,
  type Anuncio,
  type Aula,
  type MiembroAula,
} from '@mentorapredict/core/classroom/api'
import { useRouter, type Href } from 'expo-router'
import { useCallback } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { DataList } from '@/components/molecules/DataList'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { PageHeader } from '@/components/molecules/PageHeader'
import { colors, font, space } from '@/theme/tokens'
import { useApi } from '@/workspace/SessionContext'
import { useLoad } from '../shared/useLoad'
import { Waiting } from '../shared/Waiting'
import { formatDate, formatDateTime, memberName } from './format'
import { isUuid } from './validation'

interface DetailData {
  aula: Aula
  miembros: MiembroAula[]
}

/** Pinned first, then the most recent, without depending on the order of the answer. */
function inReadingOrder(items: readonly Anuncio[]) {
  return [...items].sort((left, right) => {
    if (left.fijado !== right.fijado) return left.fijado ? -1 : 1
    return new Date(right.publicadoEn).getTime() - new Date(left.publicadoEn).getTime()
  })
}

function dataOf(aula: Aula) {
  return [
    ['Código', aula.codigo],
    ['Año lectivo', String(aula.anioLectivo)],
    ['Paralelo', aula.paraleloId],
    ['Asignatura', aula.asignaturaId],
    ['Docente titular', aula.docenteId],
    ['Creada', formatDate(aula.creadaEn)],
    ['Última actualización', formatDate(aula.actualizadaEn)],
  ] as const
}

function AnnouncementCard({ anuncio }: { anuncio: Anuncio }) {
  return (
    <Card>
      <View style={styles.rowBetween}>
        <Text style={styles.itemTitle}>{anuncio.titulo}</Text>
        {anuncio.fijado && <Badge label="Fijado" />}
      </View>
      <Text style={styles.paragraph}>{anuncio.contenido}</Text>
      <Text style={styles.meta}>Publicado el {formatDateTime(anuncio.publicadoEn)}</Text>
      <Text style={styles.mono}>Autor: {anuncio.autorId}</Text>
    </Card>
  )
}

function AnnouncementsSection({ aulaId }: { aulaId: string }) {
  const api = useApi()
  const load = useCallback(() => listarAnuncios(api, aulaId), [api, aulaId])
  const { result, reload } = useLoad(load)

  return (
    <>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        Anuncios
      </Text>
      {!result && <Waiting label="Cargando los anuncios…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok &&
        (result.data.length === 0 ? (
          <Alert
            tone="info"
            title="Aún no hay anuncios en esta aula."
            body="Cuando el docente publique uno, lo verá aquí."
          />
        ) : (
          inReadingOrder(result.data).map((anuncio) => <AnnouncementCard key={anuncio.id} anuncio={anuncio} />)
        ))}
    </>
  )
}

function MemberCard({ miembro }: { miembro: MiembroAula }) {
  return (
    <Card>
      <View style={styles.rowBetween}>
        <Text style={styles.itemTitle}>{memberName(miembro.nombreVisible)}</Text>
        <Badge label={miembro.rol === 'ESTUDIANTE' ? 'Estudiante' : 'Docente'} />
      </View>
      <Text style={styles.mono}>{miembro.usuarioId}</Text>
      <Text style={styles.meta}>Se unió el {formatDate(miembro.unidoEn)}</Text>
      {miembro.estado === 'RETIRADO' && <Badge label="Retirado" />}
    </Card>
  )
}

function MembersSection({ miembros, closed }: { miembros: MiembroAula[]; closed: boolean }) {
  return (
    <>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        Estudiantes
      </Text>
      {closed && (
        <Alert
          tone="info"
          title="El aula está cerrada"
          body="No se pueden matricular ni retirar estudiantes. La lista sigue disponible."
        />
      )}
      {miembros.length === 0 ? (
        <Alert
          tone="info"
          title="Aún no hay estudiantes matriculados."
          body="Los estudiantes que se matriculen en esta aula aparecerán aquí."
        />
      ) : (
        miembros.map((miembro) => <MemberCard key={miembro.usuarioId} miembro={miembro} />)
      )}
    </>
  )
}

function ClassroomView({ aula, miembros, onBack }: { aula: Aula; miembros: MiembroAula[]; onBack: () => void }) {
  const open = aula.estado === 'ACTIVA'
  return (
    <>
      <PageHeader title={aula.nombre} lead={`${aula.codigo} · Año lectivo ${aula.anioLectivo}`} />
      <View style={styles.statusRow}>
        <Badge label={open ? 'Activa' : 'Cerrada'} />
        <Button variant="secondary" label="Volver a mis aulas" onPress={onBack} />
      </View>
      {!open && (
        <Alert
          tone="info"
          title="Aula cerrada"
          body="El aula conserva sus datos y sus estudiantes, pero ya no admite cambios."
        />
      )}
      <Text style={styles.sectionTitle} accessibilityRole="header">
        Datos del aula
      </Text>
      <DataList rows={dataOf(aula)} />
      <AnnouncementsSection aulaId={aula.id} />
      <MembersSection miembros={miembros} closed={!open} />
    </>
  )
}

/** Read-only view of a classroom: its data, announcements and members. */
export function ClassroomDetailScreen({ id }: { id: string }) {
  const router = useRouter()
  const api = useApi()
  const valid = isUuid(id)

  const load = useCallback(async (): Promise<ApiResult<DetailData>> => {
    if (!valid) return { ok: false, failure: 'not-found', body: null }
    const [aula, miembros] = await Promise.all([obtenerAula(api, id), listarMiembros(api, id)])
    if (!aula.ok) return aula
    if (!miembros.ok) return miembros
    return { ok: true, status: 200, data: { aula: aula.data, miembros: miembros.data } }
  }, [api, id, valid])

  const { result, reload } = useLoad(load)
  const back = () => router.replace('/aulas' as Href)

  if (!result) {
    return (
      <>
        <PageHeader title="Aula" />
        <Waiting label="Cargando el aula…" />
      </>
    )
  }

  if (!result.ok) {
    const texts =
      result.failure === 'not-found'
        ? { title: 'Aula no encontrada', body: 'Su institución no tiene esta aula o usted no tiene acceso.' }
        : undefined
    return (
      <>
        <PageHeader title="Aula" />
        <FailureNotice failure={result.failure} {...texts} onRetry={reload} />
        <Button variant="secondary" label="Volver a mis aulas" onPress={back} />
      </>
    )
  }

  return <ClassroomView aula={result.data.aula} miembros={result.data.miembros} onBack={back} />
}

const styles = StyleSheet.create({
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  sectionTitle: { color: colors.ink, fontSize: font.subtitle, fontWeight: '700' },
  itemTitle: { flexShrink: 1, color: colors.ink, fontSize: font.body, fontWeight: '700' },
  paragraph: { color: colors.inkSoft, fontSize: font.body },
  meta: { color: colors.inkSoft, fontSize: font.small },
  mono: { color: colors.inkSoft, fontSize: font.small, fontFamily: 'monospace' },
  rowBetween: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
})
