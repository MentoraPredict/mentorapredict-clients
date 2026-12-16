import { listDeliveries, type Delivery, type DeliveryFilter, type DeliveryStatus } from '@mentorapredict/core/integrations/api'
import { eventText } from '@mentorapredict/core/integrations/texts'
import { useCallback } from 'react'
import { useApi } from '@/api/apiContext'
import { usePaged } from '@/api/usePaged'
import { Button } from '@/components/atoms/Button'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { formatMoment } from './format'
import { DeliveryBadge } from './parts'

const PAGE = 25

interface DeliveriesTableProps {
  /** Only the deliveries of this connection. */
  integrationId?: string | undefined
  status?: DeliveryStatus | undefined
  /** The names of the connections, to say through which one each delivery went. Without it the column is not shown. */
  names?: ReadonlyMap<string, string> | undefined
  caption: string
}

/** What was sent through the connections, the most recent first, with "Cargar más" for the next page of the service. */
export function DeliveriesTable({ integrationId, status, names, caption }: DeliveriesTableProps) {
  const api = useApi()
  const filter = useCallback((): DeliveryFilter => ({ ...(integrationId && { integrationId }), ...(status && { status }) }), [integrationId, status])
  const first = useCallback(() => listDeliveries(api, filter(), { limit: PAGE }), [api, filter])
  const next = useCallback((cursor: string) => listDeliveries(api, filter(), { limit: PAGE, cursor }), [api, filter])
  const list = usePaged(first, next)
  const { result } = list

  const columns: Column<Delivery>[] = [
    { id: 'when', label: 'Cuándo', cell: (delivery) => formatMoment(delivery.occurredAt) },
    ...(names
      ? [{ id: 'connection', label: 'Conexión', cell: (delivery: Delivery) => <span className="font-semibold">{names.get(delivery.integrationId) ?? 'Una conexión que ya no existe'}</span> }]
      : []),
    { id: 'event', label: 'Qué la provocó', cell: (delivery) => eventText(delivery.event) },
    { id: 'status', label: 'Estado', cell: (delivery) => <DeliveryBadge status={delivery.status} /> },
    { id: 'attempts', label: 'Intentos', className: 'w-24', cell: (delivery) => delivery.attempts },
    { id: 'detail', label: 'Detalle', cell: (delivery) => delivery.error ?? (delivery.durationMs !== undefined ? `${delivery.durationMs} ms` : '—') },
  ]

  if (!result) return <LoadingBlock label="Cargando los envíos…" />
  if (!result.ok) return <FailureNotice failure={result.failure} onRetry={list.reload} />
  return (
    <>
      <DataTable
        dense
        // The service already sends them in pages: the table shows what has arrived.
        pageSize={100}
        caption={caption}
        columns={columns}
        rows={list.items}
        rowKey={(delivery) => delivery.id}
        emptyText="Todavía no se envió nada."
        emptyHelp="Cuando una conexión envíe algo, o la pruebe, aparecerá aquí."
      />
      {list.failure && <FailureNotice failure={list.failure} />}
      {list.hasMore && (
        <div>
          <Button variant="secondary" busy={list.loading} onClick={() => void list.loadMore()}>
            {list.loading ? 'Cargando…' : 'Cargar más envíos'}
          </Button>
        </div>
      )}
    </>
  )
}
