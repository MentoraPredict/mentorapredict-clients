import { listAuditRecords } from '@mentorapredict/core/audit/api'
import { purposeText, resourceText, RESULT_NAMES } from '@mentorapredict/core/audit/texts'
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

export function RecordsScreen() {
  const api = useApi()
  const name = useActorName()
  const page = useCallback((cursor?: string) => listAuditRecords(api, {}, { limit: 20, cursor }), [api])
  const list = usePages(page)

  return (
    <>
      <PageHeader title="Registros" lead="Quién vio o cambió qué, y cuándo." />
      <Alert tone="info" title="Cada consulta queda registrada" body="Para filtrar o revisar la integridad use la web." />
      <Loaded query={list} label="Cargando los registros…">
        {() =>
          list.items.map((record) => (
            <Entry
              key={record.id}
              title={purposeText(record.purpose)}
              lines={[
                `Quién: ${name(record.actorId)}`,
                `Sobre: ${resourceText(record.resourceType)}`,
                `Resultado: ${RESULT_NAMES[record.result]}`,
                formatMoment(record.occurredAt),
              ]}
            />
          ))
        }
      </Loaded>
      <LoadMore hasMore={list.hasMore} loading={list.loading} failure={list.failure} onPress={() => void list.loadMore()} />
    </>
  )
}
