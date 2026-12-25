import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useApi } from '@/api/apiContext'
import type { ApiResult, Failure } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { useDetailCrumb, useWorkspace } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { NotFoundPage } from '@/pages/StatusPages'
import { usePageTitle } from '@/pages/usePageTitle'
import { cerrarAula, listarMiembros, obtenerAula, type Aula, type MiembroAula } from './api'
import { AnunciosAula } from './AnunciosAula'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { formatDate } from './format'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { moduleActionFailureTexts, moduleFailureTexts } from '../failures'
import { MiembrosAula } from './MiembrosAula'
import { isUuid } from './validation'

interface Data {
  aula: Aula
  miembros: MiembroAula[]
}

function closeFailureTexts(failure: Failure) {
  switch (failure) {
    case 'forbidden':
      return {
        title: 'No puede cerrar esta aula',
        body: 'Solo el docente titular o un administrador de la institución puede cerrarla.',
      }
    case 'not-found':
      return { title: 'Aula no encontrada', body: 'Su institución no tiene esta aula o usted no tiene acceso.' }
    case 'unavailable':
      return {
        title: 'No se confirmó el cierre',
        body: 'Puede reintentar: cerrar un aula ya cerrada devuelve el mismo resultado.',
      }
    default:
      return moduleActionFailureTexts(failure)
  }
}

function AulaDetails({ aula }: { aula: Aula }) {
  return (
    <Card className="p-6">
      <h2 className="mb-4 text-xl font-bold">Datos del aula</h2>
      <dl className="grid gap-5 sm:grid-cols-2">
        <div>
          <dt className="text-sm font-semibold text-ink-soft">Código</dt>
          <dd>{aula.codigo}</dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-ink-soft">Año lectivo</dt>
          <dd>{aula.anioLectivo}</dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-ink-soft">Paralelo</dt>
          <dd className="font-mono text-sm break-all">{aula.paraleloId}</dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-ink-soft">Asignatura</dt>
          <dd className="font-mono text-sm break-all">{aula.asignaturaId}</dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-ink-soft">Docente titular</dt>
          <dd className="font-mono text-sm break-all">{aula.docenteId}</dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-ink-soft">Creada</dt>
          <dd>{formatDate(aula.creadaEn)}</dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-ink-soft">Última actualización</dt>
          <dd>{formatDate(aula.actualizadaEn)}</dd>
        </div>
      </dl>
    </Card>
  )
}

function CloseClassroom({ aula, onClosed }: { aula: Aula; onClosed: (aula: Aula) => void }) {
  const api = useApi()
  const [confirming, setConfirming] = useState(false)
  const [closing, setClosing] = useState(false)
  const [result, setResult] = useState<ApiResult<Aula> | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)

  useEffect(() => {
    if (confirming || !restoreFocus.current) return
    restoreFocus.current = false
    triggerRef.current?.focus()
  }, [confirming])

  const close = async () => {
    if (closing) return
    setClosing(true)
    setResult(null)
    const answer = await cerrarAula(api, aula.id)
    setClosing(false)
    setResult(answer)
    if (!answer.ok) return
    restoreFocus.current = false
    setConfirming(false)
    onClosed(answer.data)
  }

  if (aula.estado === 'ARCHIVADA') {
    return (
      <Alert tone="info" title="Aula cerrada">
        <p>El aula conserva sus datos y sus estudiantes, pero ya no admite cambios.</p>
      </Alert>
    )
  }

  return (
    <Card className="p-6">
      <h2 className="mb-2 text-xl font-bold">Cierre del aula</h2>
      <p className="mb-4 text-ink-soft">
        Al cerrar el aula no se podrán matricular ni retirar estudiantes. La consulta seguirá disponible.
      </p>
      {confirming ? (
        <Alert tone="warning" focus title={`Confirme el cierre de “${aula.nombre}”`}>
          <p>Esta acción no se puede deshacer desde la aplicación.</p>
          <div className="flex flex-wrap gap-3">
            <Button variant="danger" busy={closing} onClick={() => void close()}>
              {closing ? 'Cerrando…' : 'Cerrar aula'}
            </Button>
            <Button
              variant="secondary"
              disabled={closing}
              onClick={() => {
                restoreFocus.current = true
                setConfirming(false)
              }}
            >
              Cancelar
            </Button>
          </div>
        </Alert>
      ) : (
        <Button
          ref={triggerRef}
          variant="danger"
          onClick={() => {
            restoreFocus.current = false
            setConfirming(true)
          }}
        >
          Cerrar aula
        </Button>
      )}
      {result && !result.ok && (
        <div className="mt-4">
          <FailureNotice
            failure={result.failure}
            {...closeFailureTexts(result.failure)}
            onRetry={() => void close()}
          />
        </div>
      )}
    </Card>
  )
}

/** The classroom and its members as they are now: with what was closed or enrolled on this screen. */
function useClassroom(aulaId: string, valid: boolean) {
  const api = useApi()
  const load = useCallback(async (): Promise<ApiResult<Data>> => {
    if (!valid) return { ok: false, failure: 'not-found', body: null }
    const [aula, miembros] = await Promise.all([
      obtenerAula(api, aulaId),
      listarMiembros(api, aulaId),
    ])
    if (!aula.ok) return aula
    if (!miembros.ok) return miembros
    return { ok: true, status: 200, data: { aula: aula.data, miembros: miembros.data } }
  }, [api, aulaId, valid])
  const { result, reload } = useQuery(load)
  const [closed, setClosed] = useState<Aula | null>(null)
  const [members, setMembers] = useState<MiembroAula[] | null>(null)
  const base = result?.ok ? result.data : null
  const aula = closed ?? base?.aula ?? null
  const list = members ?? base?.miembros ?? null
  return { result, reload, aula, list, setClosed, setMembers }
}

interface ClassroomViewProps {
  aula: Aula
  list: MiembroAula[]
  canManage: boolean
  onMembers: (change: (current: MiembroAula[] | null) => MiembroAula[]) => void
  onClosed: (aula: Aula) => void
}

function ClassroomView({ aula, list, canManage, onMembers, onClosed }: ClassroomViewProps) {
  const open = aula.estado === 'ACTIVA'
  return (
    <>
      <PageHeader title={aula.nombre} meta={`${aula.codigo} · Año lectivo ${aula.anioLectivo}`}>
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={open ? 'brand' : 'neutral'}>{open ? 'Activa' : 'Cerrada'}</Badge>
          <Link to="/classrooms" className={buttonStyles('secondary')}>
            Volver a mis aulas
          </Link>
        </div>
      </PageHeader>
      <AulaDetails aula={aula} />
      <AnunciosAula aula={aula} canManage={canManage} />
      <MiembrosAula
        aula={aula}
        miembros={list}
        canManage={canManage}
        onEnrolled={(miembro) =>
          onMembers((current) => {
            const actuales = current ?? list
            const exists = actuales.some((item) => item.usuarioId === miembro.usuarioId)
            return exists
              ? actuales.map((item) => (item.usuarioId === miembro.usuarioId ? miembro : item))
              : [...actuales, miembro]
          })
        }
        onWithdrawn={(estudianteId) =>
          onMembers((current) => (current ?? list).filter((item) => item.usuarioId !== estudianteId))
        }
      />
      {canManage && <CloseClassroom aula={aula} onClosed={onClosed} />}
    </>
  )
}

export function AulaDetallePage() {
  const { aulaId = '' } = useParams()
  const { activeRole } = useWorkspace()
  const canManage = activeRole === 'DOC' || activeRole === 'ADM'
  const valid = isUuid(aulaId)
  const { result, reload, aula, list, setClosed, setMembers } = useClassroom(aulaId, valid)

  usePageTitle(aula?.nombre ?? 'Aula')
  useDetailCrumb(aula?.nombre)

  if (!valid) return <NotFoundPage />

  return (
    <>
      {!result && <LoadingBlock label="Cargando el aula…" />}
      {result && !result.ok && (
        <FailureNotice
          failure={result.failure}
          {...(result.failure === 'not-found'
            ? {
                title: 'Aula no encontrada',
                body: 'Su institución no tiene esta aula o usted no tiene acceso.',
              }
            : moduleFailureTexts(result.failure))}
          onRetry={reload}
        />
      )}
      {aula && list && <ClassroomView aula={aula} list={list} canManage={canManage} onMembers={setMembers} onClosed={setClosed} />}
    </>
  )
}
