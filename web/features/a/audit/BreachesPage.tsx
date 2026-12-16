import { listBreaches, type Breach } from '@mentorapredict/core/audit/api'
import { noticeText } from '@mentorapredict/core/audit/texts'
import { useCallback } from 'react'
import { Link } from 'react-router'
import { useApi } from '@/api/apiContext'
import { usePaged } from '@/api/usePaged'
import { Button } from '@/components/atoms/Button'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { PageHeader } from '@/components/molecules/PageHeader'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { usePageTitle } from '@/pages/usePageTitle'
import { formatMoment } from './format'

const COLUMNS: readonly Column<Breach>[] = [
  { id: 'known', label: 'Se conoció', sort: (breach) => breach.knownAt, cell: (breach) => formatMoment(breach.knownAt) },
  {
    id: 'what',
    label: 'Qué pasó',
    cell: (breach) => (
      <Link to={`/audit/breaches/${breach.id}`} className="text-brand underline">
        {breach.summary}
      </Link>
    ),
  },
  { id: 'deadline', label: 'Aviso a los afectados', sort: (breach) => breach.noticeDeadline, cell: (breach) => noticeText(breach.noticeDeadline) },
]

/** "Brechas": the security incidents that reached personal data, with their deadline of 24 hours. */
export default function BreachesPage() {
  usePageTitle('Brechas de datos')
  const api = useApi()
  const first = useCallback(() => listBreaches(api, { limit: 50 }), [api])
  const next = useCallback((cursor: string) => listBreaches(api, { limit: 50, cursor }), [api])
  const list = usePaged(first, next)
  const { result } = list

  return (
    <>
      <PageHeader title="Brechas de datos" lead="Cuando alguien accede a datos que no debía, se registra aquí: la auditoría calcula qué datos alcanzó y corre un plazo de 24 horas para avisar a los afectados." />
      <div className="flex max-w-5xl flex-col gap-4">
        <div>
          <Link to="/audit/breaches/new" className={buttonStyles('primary')}>
            Registrar una brecha
          </Link>
        </div>
        {!result && <LoadingBlock label="Cargando las brechas…" />}
        {result && !result.ok && <FailureNotice failure={result.failure} onRetry={list.reload} />}
        {result?.ok && (
          <>
            <DataTable caption="Brechas registradas" columns={COLUMNS} rows={list.items} rowKey={(breach) => breach.id} emptyText="No hay brechas registradas." />
            {list.failure && <FailureNotice failure={list.failure} />}
            {list.hasMore && (
              <div>
                <Button variant="secondary" busy={list.loading} onClick={() => void list.loadMore()}>
                  {list.loading ? 'Cargando…' : 'Cargar más brechas'}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
