import { listAnomalyAlerts, type AnomalyAlert, type AnomalyType } from '@mentorapredict/core/audit/api'
import { ANOMALY_NAMES, anomalyText, producerText } from '@mentorapredict/core/audit/texts'
import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useApi } from '@/api/apiContext'
import { usePaged } from '@/api/usePaged'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { PageHeader } from '@/components/molecules/PageHeader'
import { SelectField } from '@/components/molecules/SelectField'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { usePageTitle } from '@/pages/usePageTitle'
import { formatMoment } from './format'
import { useActors } from './useActors'

/** "Alertas": what the audit detected out of the usual, from the most recent. */
export default function AlertsPage() {
  usePageTitle('Alertas de auditoría')
  const api = useApi()
  const actors = useActors()
  const [type, setType] = useState<AnomalyType | ''>('')
  const first = useCallback(() => listAnomalyAlerts(api, type || undefined, { limit: 50 }), [api, type])
  const next = useCallback((cursor: string) => listAnomalyAlerts(api, type || undefined, { limit: 50, cursor }), [api, type])
  const list = usePaged(first, next)
  const { result } = list

  const columns = useMemo<readonly Column<AnomalyAlert>[]>(
    () => [
      { id: 'when', label: 'Detectada', sort: (alert) => alert.detectedAt, cell: (alert) => formatMoment(alert.detectedAt) },
      { id: 'type', label: 'Alerta', sort: (alert) => ANOMALY_NAMES[alert.type], cell: (alert) => <Badge tone="brand">{ANOMALY_NAMES[alert.type]}</Badge> },
      {
        id: 'about',
        label: 'De quién',
        cell: (alert) =>
          alert.actorId ? (
            <Link to={`/audit?actorId=${encodeURIComponent(alert.actorId)}`} className="text-brand underline">
              {actors.person(alert.actorId)}
            </Link>
          ) : alert.producer ? (
            producerText(alert.producer)
          ) : (
            <span className="text-ink-soft">—</span>
          ),
      },
      { id: 'what', label: 'Qué detectó', cell: (alert) => anomalyText(alert) },
    ],
    [actors],
  )

  return (
    <>
      <PageHeader
        title="Alertas de auditoría"
        lead="La auditoría revisa sola la bitácora y avisa de lo que sale de lo habitual: muchas consultas seguidas, registros que faltan, un servicio que dejó de publicar o una cadena que no coincide."
      />
      <div className="flex max-w-5xl flex-col gap-4">
        <div className="max-w-xs">
          <SelectField label="Tipo de alerta" value={type} onChange={(event) => setType(event.target.value as AnomalyType | '')}>
            <option value="">Todas</option>
            {Object.entries(ANOMALY_NAMES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </SelectField>
        </div>
        {!result && <LoadingBlock label="Cargando las alertas…" />}
        {result && !result.ok && <FailureNotice failure={result.failure} onRetry={list.reload} />}
        {result?.ok && (
          <>
            <DataTable
              caption="Alertas de auditoría"
              columns={columns}
              rows={list.items}
              rowKey={(alert) => alert.id}
              emptyText="No hay alertas."
              emptyHelp="Cuando la auditoría detecte algo fuera de lo habitual, aparecerá aquí."
            />
            {list.failure && <FailureNotice failure={list.failure} />}
            {list.hasMore && (
              <div>
                <Button variant="secondary" busy={list.loading} onClick={() => void list.loadMore()}>
                  {list.loading ? 'Cargando…' : 'Cargar más alertas'}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
