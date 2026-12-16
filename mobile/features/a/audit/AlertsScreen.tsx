import { listAnomalyAlerts } from '@mentorapredict/core/audit/api'
import { ANOMALY_NAMES, anomalyText, producerText } from '@mentorapredict/core/audit/texts'
import { useCallback } from 'react'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { useApi } from '@/workspace/SessionContext'
import { Entry } from '../shared/Entry'
import { formatMoment } from '../shared/format'
import { Loaded } from '../shared/Loaded'
import { LoadMore } from '../shared/LoadMore'
import { useActorName } from '../shared/useActorName'
import { usePages } from '../shared/usePages'

export function AlertsScreen() {
  const api = useApi()
  const name = useActorName()
  const page = useCallback((cursor?: string) => listAnomalyAlerts(api, undefined, { limit: 20, cursor }), [api])
  const list = usePages(page)

  return (
    <>
      <PageHeader title="Alertas de auditoría" lead="Lo que la auditoría detectó fuera de lo habitual, de lo más reciente a lo más antiguo." />
      <Loaded query={list} label="Cargando las alertas…">
        {() =>
          list.items.length === 0 ? (
            <Alert tone="success" title="No hay alertas" />
          ) : (
            list.items.map((alert) => (
              <Entry
                key={alert.id}
                title={ANOMALY_NAMES[alert.type]}
                lines={[
                  anomalyText(alert),
                  ...(alert.actorId ? [`De: ${name(alert.actorId)}`] : []),
                  ...(alert.producer ? [`Servicio: ${producerText(alert.producer)}`] : []),
                  `Detectada: ${formatMoment(alert.detectedAt)}`,
                ]}
              />
            ))
          )
        }
      </Loaded>
      <LoadMore hasMore={list.hasMore} loading={list.loading} failure={list.failure} onPress={() => void list.loadMore()} />
    </>
  )
}
