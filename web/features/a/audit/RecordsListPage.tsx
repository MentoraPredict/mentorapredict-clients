import { listAuditRecords, type AuditRecord, type RecordFilter, type RecordKind } from '@mentorapredict/core/audit/api'
import { KIND_NAMES, producerText, purposeText, resourceText, RESULT_NAMES } from '@mentorapredict/core/audit/texts'
import type { SearchConfig } from '@mentorapredict/core/query/tableQuery'
import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { useApi } from '@/api/apiContext'
import { usePaged } from '@/api/usePaged'
import { useWorkspace } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { HiddenTitle } from '@/components/molecules/HiddenTitle'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { usePageTitle } from '@/pages/usePageTitle'
import { dayAfter, dayStart, formatMoment } from './format'
import { FILTER_KEYS, RecordsFilter, type FilterValues } from './RecordsFilter'
import { useActors } from './useActors'

const TITLE = 'Registros de auditoría'
const HELP =
  'Todo lo que se vio o se cambió en la institución, del más reciente al más antiguo. Un registro no se puede cambiar ni borrar. Abra uno para ver sus detalles.'
const PAGE = 50

/** What is in the address, only the filters that the person can set. */
const fromAddress = (params: URLSearchParams): FilterValues =>
  Object.fromEntries(FILTER_KEYS.map((key) => [key, params.get(key) ?? ''])) as FilterValues

/** What the service takes: the days become the instants where they start. */
function toFilter(values: FilterValues): RecordFilter {
  return {
    ...(values.kind && { kind: values.kind as RecordKind }),
    ...(values.producer && { producer: values.producer }),
    ...(values.actorId && { actorId: values.actorId }),
    ...(values.from && { from: dayStart(values.from) }),
    ...(values.to && { to: dayAfter(values.to) }),
  }
}

/** First page of "Auditoría": the records of the institution, with the filters that the service gives. */
export default function RecordsListPage() {
  usePageTitle(TITLE)
  const api = useApi()
  const { actionsHost } = useWorkspace()
  const actors = useActors()
  const [params, setParams] = useSearchParams()
  const query = params.toString()
  const values = useMemo(() => fromAddress(new URLSearchParams(query)), [query])
  const filter = useMemo(() => toFilter(values), [values])

  const first = useCallback(() => listAuditRecords(api, filter, { limit: PAGE }), [api, filter])
  const next = useCallback((cursor: string) => listAuditRecords(api, filter, { limit: PAGE, cursor }), [api, filter])
  const list = usePaged(first, next)
  const { result } = list

  const apply = (chosen: FilterValues) => setParams(Object.fromEntries(FILTER_KEYS.filter((key) => chosen[key] !== '').map((key) => [key, chosen[key]])))

  const columns = useMemo<readonly Column<AuditRecord>[]>(
    () => [
      { id: 'number', label: 'N.º', sort: (record) => record.number, cell: (record) => <span className="font-semibold tabular-nums">{record.number}</span> },
      { id: 'when', label: 'Cuándo', sort: (record) => record.occurredAt, cell: (record) => formatMoment(record.occurredAt) },
      { id: 'who', label: 'Quién', sort: (record) => actors.actor(record), cell: (record) => actors.actor(record) },
      {
        id: 'what',
        label: 'Qué',
        sort: (record) => purposeText(record.purpose),
        cell: (record) => (
          <>
            <span className="font-semibold">{purposeText(record.purpose)}</span>
            <span className="block text-sm text-ink-soft">{resourceText(record.resourceType)}</span>
          </>
        ),
      },
      { id: 'producer', label: 'Servicio', sort: (record) => producerText(record.producer), cell: (record) => producerText(record.producer) },
      { id: 'kind', label: 'Tipo', sort: (record) => record.kind, cell: (record) => <Badge tone={record.kind === 'CHANGE' ? 'brand' : 'neutral'}>{KIND_NAMES[record.kind]}</Badge> },
      {
        id: 'result',
        label: 'Resultado',
        sort: (record) => record.result,
        cell: (record) => <Badge tone={record.result === 'DENIED' ? 'brand' : 'neutral'}>{RESULT_NAMES[record.result]}</Badge>,
      },
    ],
    [actors],
  )

  const search = useMemo<SearchConfig<AuditRecord>>(
    () => ({
      fields: [
        { id: 'what', label: 'Qué', text: (record) => `${purposeText(record.purpose)} ${resourceText(record.resourceType)}` },
        { id: 'who', label: 'Quién', text: (record) => actors.actor(record) },
        { id: 'producer', label: 'Servicio', text: (record) => producerText(record.producer) },
      ],
      filters: [
        { id: 'allowed', label: 'Permitidos', group: 'Resultado', test: (record) => record.result === 'ALLOWED' },
        { id: 'denied', label: 'Denegados', group: 'Resultado', test: (record) => record.result === 'DENIED' },
        { id: 'reported', label: 'Los publicó el servicio', group: 'Origen', test: (record) => record.origin === 'REPORTED' },
        { id: 'derived', label: 'Los derivó la auditoría', group: 'Origen', test: (record) => record.origin === 'DERIVED' },
      ],
      groups: [
        { id: 'producer', label: 'Servicio', keys: (record) => [record.producer], valueLabel: producerText },
        { id: 'kind', label: 'Tipo', keys: (record) => [record.kind], valueLabel: (key) => KIND_NAMES[key as RecordKind] ?? key },
        { id: 'what', label: 'Qué', keys: (record) => [record.purpose], valueLabel: purposeText },
      ],
    }),
    [actors],
  )

  return (
    <>
      <RecordsFilter key={query} value={values} users={actors.users} person={actors.person} onApply={apply} />
      {!result && (
        <>
          <HiddenTitle>{TITLE}</HiddenTitle>
          <LoadingBlock label="Cargando los registros…" />
        </>
      )}
      {result && !result.ok && (
        <>
          <HiddenTitle>{TITLE}</HiddenTitle>
          <FailureNotice failure={result.failure} onRetry={list.reload} />
        </>
      )}
      {result?.ok && (
        <>
          <DataTable
            title={TITLE}
            help={HELP}
            searchHost={actionsHost}
            caption="Registros de auditoría"
            columns={columns}
            rows={list.items}
            rowKey={(record) => record.id}
            rowLabel={(record) => `Registro ${record.number}`}
            search={search}
            searchPlaceholder="Buscar en lo que se ve…"
            emptyText="No hay registros con esos filtros."
            emptyHelp="Quite algún filtro o amplíe los días."
            rowHref={(record) => `/audit/records/${record.id}`}
          />
          <p className="text-sm text-ink-soft">
            {list.hasMore ? `Se muestran los ${list.items.length} más recientes.` : `Se muestran los ${list.items.length} registros que hay.`} Esta consulta también queda registrada como un acceso a la bitácora.
          </p>
          {list.failure && <FailureNotice failure={list.failure} />}
          {list.hasMore && (
            <div>
              <Button variant="secondary" busy={list.loading} onClick={() => void list.loadMore()}>
                {list.loading ? 'Cargando…' : 'Cargar más registros'}
              </Button>
            </div>
          )}
        </>
      )}
    </>
  )
}
