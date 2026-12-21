import { readAccessReport, type ResourceAccess } from '@mentorapredict/core/audit/api'
import { purposeText, RESOURCE_NAMES, resourceText, RESULT_NAMES, rolesText } from '@mentorapredict/core/audit/texts'
import { isUuid } from '@mentorapredict/core/identity/validation'
import { useCallback, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { useApi } from '@/api/apiContext'
import { usePaged } from '@/api/usePaged'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { PageHeader } from '@/components/molecules/PageHeader'
import { SelectField } from '@/components/molecules/SelectField'
import { TextField } from '@/components/molecules/TextField'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { usePageTitle } from '@/pages/usePageTitle'
import { formatMoment } from './format'

interface Resource {
  resourceType: string
  resourceId: string
}

/** A report row has no identifier: its position tells two apart. */
type Row = ResourceAccess & { key: number }

const COLUMNS: readonly Column<Row>[] = [
  { id: 'when', label: 'Cuándo', sort: (access) => access.occurredAt, cell: (access) => formatMoment(access.occurredAt) },
  { id: 'roles', label: 'Con qué rol', cell: (access) => rolesText(access.roles) },
  { id: 'purpose', label: 'Para qué', cell: (access) => purposeText(access.purpose) },
  { id: 'result', label: 'Resultado', cell: (access) => <Badge tone={access.result === 'DENIED' ? 'warning' : 'neutral'}>{RESULT_NAMES[access.result]}</Badge> },
]

function Accesses({ resourceType, resourceId }: Resource) {
  const api = useApi()
  const first = useCallback(() => readAccessReport(api, resourceType, resourceId, { limit: 50 }), [api, resourceType, resourceId])
  const next = useCallback((cursor: string) => readAccessReport(api, resourceType, resourceId, { limit: 50, cursor }), [api, resourceType, resourceId])
  const list = usePaged(first, next)
  const { result } = list

  if (!result) return <LoadingBlock label="Cargando los accesos…" />
  if (!result.ok) return <FailureNotice failure={result.failure} onRetry={list.reload} />
  return (
    <>
      <DataTable
        caption={`Accesos: ${resourceText(resourceType)}`}
        columns={COLUMNS}
        rows={list.items.map((access, key) => ({ ...access, key }))}
        rowKey={(access) => String(access.key)}
        emptyText="Nadie ha accedido a este dato."
        emptyHelp="Revise que el tipo y el identificador sean los correctos."
      />
      {list.failure && <FailureNotice failure={list.failure} />}
      {list.hasMore && (
        <div>
          <Button variant="secondary" busy={list.loading} onClick={() => void list.loadMore()}>
            {list.loading ? 'Cargando…' : 'Cargar más accesos'}
          </Button>
        </div>
      )}
    </>
  )
}

function ResourceForm({ value, onChoose }: { value: Resource; onChoose: (resource: Resource) => void }) {
  const [draft, setDraft] = useState(value)
  const [asked, setAsked] = useState(false)
  const wrong = !isUuid(draft.resourceId.trim())

  function submit(event: FormEvent) {
    event.preventDefault()
    setAsked(true)
    if (!wrong) onChoose({ resourceType: draft.resourceType, resourceId: draft.resourceId.trim().toLowerCase() })
  }

  return (
    <Card className="p-4">
      <form noValidate onSubmit={submit} aria-label="Dato que se consulta" className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Tipo de dato" value={draft.resourceType} onChange={(event) => setDraft({ ...draft, resourceType: event.target.value })}>
            {Object.entries(RESOURCE_NAMES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Identificador"
            value={draft.resourceId}
            onChange={(event) => setDraft({ ...draft, resourceId: event.target.value })}
            error={asked && wrong ? 'Escriba un identificador con el formato UUID.' : undefined}
          />
        </div>
        <div>
          <Button type="submit">Ver los accesos</Button>
        </div>
      </form>
    </Card>
  )
}

/** "Accesos a un dato": with which roles a record of a person was reached, without naming anybody. */
export default function AccessReportPage() {
  usePageTitle('Accesos a un dato')
  const [search, setSearch] = useSearchParams()
  const resource = { resourceType: search.get('resourceType') ?? 'STUDENT', resourceId: search.get('resourceId') ?? '' }
  const chosen = resource.resourceId !== ''

  return (
    <>
      <PageHeader
        title="Accesos a un dato"
        lead="Sirve para responder a una persona que pregunta quién vio su información: muestra cuándo, con qué rol y para qué, sin nombrar a nadie. La consulta queda registrada."
      />
      <div className="flex max-w-5xl flex-col gap-4">
        <ResourceForm key={`${resource.resourceType}/${resource.resourceId}`} value={resource} onChoose={(next) => setSearch({ ...next })} />
        {chosen && <Accesses {...resource} />}
      </div>
    </>
  )
}
