import { readBreach, type AffectedResource, type BreachReport } from '@mentorapredict/core/audit/api'
import { noticeText, resourceText, shortId } from '@mentorapredict/core/audit/texts'
import { useCallback } from 'react'
import { Link, useParams } from 'react-router'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { useDetailCrumb } from '@/app/workspaceContext'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { Field, FieldGroup } from '@/components/molecules/Field'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { PageHeader } from '@/components/molecules/PageHeader'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { usePageTitle } from '@/pages/usePageTitle'
import { formatMoment } from './format'
import { useActors } from './useActors'

const COLUMNS: readonly Column<AffectedResource>[] = [
  { id: 'type', label: 'Tipo de dato', sort: (item) => resourceText(item.resourceType), cell: (item) => resourceText(item.resourceType) },
  {
    id: 'id',
    label: 'Identificador',
    cell: (item) => (
      <Link to={`/audit/access-report?resourceType=${encodeURIComponent(item.resourceType)}&resourceId=${encodeURIComponent(item.resourceId)}`} className="text-brand underline">
        {shortId(item.resourceId)}…
      </Link>
    ),
  },
]

function Report({ data }: { data: BreachReport }) {
  const actors = useActors()
  const { breach, affected } = data
  return (
    <>
      <Alert tone="warning" title={noticeText(breach.noticeDeadline)}>
        <p>El aviso no se envía desde esta aplicación: hágalo por el medio que la institución tenga definido.</p>
      </Alert>
      <Card className="p-4">
        <FieldGroup>
          <Field label="Qué pasó">{breach.summary}</Field>
          <Field label="Se conoció">{formatMoment(breach.knownAt)}</Field>
          <Field label="Límite para avisar">{formatMoment(breach.noticeDeadline)}</Field>
          <Field label="Periodo revisado">
            {formatMoment(breach.from)} – {formatMoment(breach.to)}
          </Field>
          <Field label="Cuenta usada">{breach.actorId ? actors.person(breach.actorId) : 'No se indicó'}</Field>
          <Field label="Tipo de dato">{breach.resourceType ? resourceText(breach.resourceType) : 'Todos'}</Field>
        </FieldGroup>
      </Card>
      <DataTable
        caption="Datos alcanzados"
        columns={COLUMNS}
        rows={affected}
        rowKey={(item) => `${item.resourceType}/${item.resourceId}`}
        emptyText="No consta ningún dato leído o modificado en ese periodo."
      />
    </>
  )
}

/** One breach with what it reached. The list was fixed when it was registered. */
export default function BreachDetailPage() {
  const { breachId = '' } = useParams()
  const api = useApi()
  const load = useCallback(() => readBreach(api, breachId), [api, breachId])
  const { result, reload } = useQuery(load)
  usePageTitle('Brecha de datos')
  useDetailCrumb(result?.ok ? 'Brecha' : undefined)

  return (
    <>
      <PageHeader title="Brecha de datos" lead="Lo que se registró y los datos que alcanzó. No se puede cambiar ni borrar." />
      <div className="flex max-w-5xl flex-col gap-4">
        {!result && <LoadingBlock label="Cargando la brecha…" />}
        {result && !result.ok && (
          <FailureNotice failure={result.failure} onRetry={reload} {...(result.failure === 'not-found' ? { title: 'No existe esa brecha', body: 'Puede que el enlace esté incompleto.' } : {})} />
        )}
        {result?.ok && <Report data={result.data} />}
        <div>
          <Link to="/audit/breaches" className={buttonStyles('secondary')}>
            Volver a las brechas
          </Link>
        </div>
      </div>
    </>
  )
}
