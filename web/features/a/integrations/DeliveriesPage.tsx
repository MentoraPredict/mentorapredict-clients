import { listIntegrations, type DeliveryStatus } from '@mentorapredict/core/integrations/api'
import { DELIVERY_NAMES } from '@mentorapredict/core/integrations/texts'
import { useCallback, useMemo, useState } from 'react'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { Card } from '@/components/atoms/Card'
import { DevelopmentNotice } from '@/components/molecules/DevelopmentNotice'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { PageHeader } from '@/components/molecules/PageHeader'
import { SelectField } from '@/components/molecules/SelectField'
import { usePageTitle } from '@/pages/usePageTitle'
import { DeliveriesTable } from './DeliveriesTable'
import { NOTICE } from './parts'

/** "Envíos": what the platform sent through the connections and whether it arrived, with a filter by connection and by state. */
export default function DeliveriesPage() {
  usePageTitle('Envíos')
  const api = useApi()
  const load = useCallback(() => listIntegrations(api), [api])
  const { result, reload } = useQuery(load)
  const [integrationId, setIntegrationId] = useState('')
  const [status, setStatus] = useState<DeliveryStatus | ''>('')
  const names = useMemo(() => new Map(result?.ok ? result.data.items.map((item) => [item.id, item.name] as const) : []), [result])

  return (
    <>
      <PageHeader title="Envíos" lead="Lo que la plataforma envió por cada conexión, lo más reciente primero, y si llegó. Una prueba de conexión también cuenta como un envío." />
      <DevelopmentNotice>{NOTICE}</DevelopmentNotice>
      {!result && <LoadingBlock label="Cargando las conexiones…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && (
        <div className="flex flex-col gap-4">
          <Card className="grid max-w-3xl gap-4 p-4 sm:grid-cols-2">
            <SelectField label="Conexión" value={integrationId} onChange={(event) => setIntegrationId(event.target.value)}>
              <option value="">Todas</option>
              {result.data.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <SelectField label="Estado" value={status} onChange={(event) => setStatus(event.target.value as DeliveryStatus | '')}>
              <option value="">Todos</option>
              {(Object.keys(DELIVERY_NAMES) as DeliveryStatus[]).map((value) => (
                <option key={value} value={value}>
                  {DELIVERY_NAMES[value]}
                </option>
              ))}
            </SelectField>
          </Card>
          <DeliveriesTable
            caption="Envíos de las conexiones"
            integrationId={integrationId || undefined}
            status={status || undefined}
            names={names}
          />
        </div>
      )}
    </>
  )
}
