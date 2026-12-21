import { listBreaches, readBreach, type Breach } from '@mentorapredict/core/audit/api'
import { noticeText, resourceText } from '@mentorapredict/core/audit/texts'
import { useCallback, useState } from 'react'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { DataList } from '@/components/molecules/DataList'
import { PageHeader } from '@/components/molecules/PageHeader'
import { useApi } from '@/workspace/SessionContext'
import { Entry } from '../shared/Entry'
import { formatMoment } from '../shared/format'
import { Loaded } from '../shared/Loaded'
import { LoadMore } from '../shared/LoadMore'
import { useLoad } from '../shared/useLoad'
import { usePages } from '../shared/usePages'

/** How many resources of each type a breach reached. */
function Reached({ breachId }: { breachId: string }) {
  const api = useApi()
  const load = useCallback(() => readBreach(api, breachId), [api, breachId])
  const query = useLoad(load)

  return (
    <Loaded query={query} label="Cargando lo que alcanzó…">
      {({ affected }) => {
        if (affected.length === 0) return <Alert tone="info" title="No consta ningún dato leído o modificado" />
        const counts = new Map<string, number>()
        for (const item of affected) counts.set(item.resourceType, (counts.get(item.resourceType) ?? 0) + 1)
        return <DataList rows={[...counts].map(([type, count]) => [resourceText(type), `${count} alcanzados`] as const)} />
      }}
    </Loaded>
  )
}

function BreachEntry({ breach }: { breach: Breach }) {
  const [open, setOpen] = useState(false)
  return (
    <Entry title={breach.summary} lines={[noticeText(breach.noticeDeadline), `Se conoció: ${formatMoment(breach.knownAt)}`]}>
      <Button variant="secondary" label={open ? 'Ocultar lo que alcanzó' : 'Ver lo que alcanzó'} onPress={() => setOpen((value) => !value)} />
      {open && <Reached breachId={breach.id} />}
    </Entry>
  )
}

export function BreachesScreen() {
  const api = useApi()
  const page = useCallback((cursor?: string) => listBreaches(api, { limit: 20, cursor }), [api])
  const list = usePages(page)

  return (
    <>
      <PageHeader title="Brechas de datos" lead="Incidentes que alcanzaron datos personales, con su plazo de 24 horas para avisar." />
      <Alert tone="info" title="Las brechas se registran en la web" />
      <Loaded query={list} label="Cargando las brechas…">
        {() =>
          list.items.length === 0 ? (
            <Alert tone="success" title="No hay brechas registradas" />
          ) : (
            list.items.map((breach) => <BreachEntry key={breach.id} breach={breach} />)
          )
        }
      </Loaded>
      <LoadMore hasMore={list.hasMore} loading={list.loading} failure={list.failure} onPress={() => void list.loadMore()} />
    </>
  )
}
