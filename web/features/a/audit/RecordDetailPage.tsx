import { readAuditRecord, type AuditRecord, type FieldChange } from '@mentorapredict/core/audit/api'
import {
  ACTOR_TYPE_NAMES,
  fieldText,
  KIND_NAMES,
  ORIGIN_NAMES,
  producerText,
  purposeText,
  resourceText,
  RESULT_NAMES,
  shortId,
  valueText,
} from '@mentorapredict/core/audit/texts'
import { useCallback } from 'react'
import { Link, useParams } from 'react-router'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { useDetailCrumb } from '@/app/workspaceContext'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { Badge } from '@/components/atoms/Badge'
import { Field, FieldGroup } from '@/components/molecules/Field'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { RecordSheet, RecordValue } from '@/components/templates/RecordSheet'
import { usePageTitle } from '@/pages/usePageTitle'
import { formatMoment } from './format'
import { useActors } from './useActors'

/** One side of a change: the value if the record carries it, and otherwise the fingerprint of a personal data. */
function side(field: string, value: string | undefined, fingerprint: string | undefined) {
  if (value !== undefined) return valueText(value, field)
  if (fingerprint !== undefined) {
    return (
      <span title="Por ser un dato personal, la bitácora guarda solo su huella y no el valor.">
        Huella <code className="text-sm">{shortId(fingerprint)}…</code>
      </span>
    )
  }
  return <span className="text-ink-soft">—</span>
}

const CHANGE_COLUMNS: readonly Column<FieldChange>[] = [
  { id: 'field', label: 'Dato', cell: (change) => <span className="font-semibold">{fieldText(change.field)}</span> },
  { id: 'before', label: 'Antes', cell: (change) => side(change.field, change.before, change.beforeFingerprint) },
  { id: 'after', label: 'Después', cell: (change) => side(change.field, change.after, change.afterFingerprint) },
]

function Chain({ record }: { record: AuditRecord }) {
  return (
    <>
      <p className="text-ink-soft">
        Cada registro guarda la huella del anterior. Si alguien cambiara uno, su huella dejaría de coincidir y la verificación de la
        integridad lo encontraría.
      </p>
      <FieldGroup>
        <Field label="Número">{record.number}</Field>
        <Field label="Huella anterior">
          <code className="text-sm break-all">{record.previousHash}</code>
        </Field>
        <Field label="Huella">
          <code className="text-sm break-all">{record.hash}</code>
        </Field>
        <Field label="Versión del formato">{record.schemaVersion}</Field>
        {record.producerSequence !== undefined && <Field label="Número del servicio">{record.producerSequence}</Field>}
        <Field label="Registrado">{formatMoment(record.recordedAt)}</Field>
        <Field label="Detalles">
          {record.details ? <pre className="overflow-x-auto text-sm">{JSON.stringify(record.details, null, 2)}</pre> : undefined}
        </Field>
      </FieldGroup>
    </>
  )
}

/** One record of the log, read only: nothing in it can be edited. */
export default function RecordDetailPage() {
  const { recordId = '' } = useParams()
  const api = useApi()
  const actors = useActors()
  const load = useCallback(() => readAuditRecord(api, recordId), [api, recordId])
  const { result, reload } = useQuery(load)
  const record = result?.ok ? result.data : undefined
  usePageTitle(record ? `Registro ${record.number}` : 'Registro de auditoría')
  useDetailCrumb(record ? `Registro ${record.number}` : undefined)

  if (!result) return <LoadingBlock label="Cargando el registro…" />
  if (!result.ok) {
    return (
      <>
        <FailureNotice
          failure={result.failure}
          onRetry={reload}
          {...(result.failure === 'not-found' ? { title: 'No hay un registro con ese identificador', body: 'Puede que el enlace esté incompleto.' } : {})}
        />
        <div>
          <Link to="/audit" className={buttonStyles('secondary')}>
            Volver a los registros
          </Link>
        </div>
      </>
    )
  }
  const { data } = result
  const tabs = [
    ...(data.changes && data.changes.length > 0
      ? [
          {
            id: 'changes',
            label: 'Cambios',
            content: (
              <DataTable dense caption="Cambios del registro" columns={CHANGE_COLUMNS} rows={data.changes} rowKey={(change) => change.field} />
            ),
          },
        ]
      : []),
    { id: 'chain', label: 'Cadena de huellas', content: <Chain record={data} /> },
  ]

  return (
    <>
      <RecordSheet
        title={`Registro ${data.number}`}
        lead="Un registro de la bitácora no se puede cambiar ni borrar. Esta pantalla solo lo muestra."
        tabsLabel="Más del registro"
        tabs={tabs}
        fields={
          <>
            <Field label="Qué pasó">
              <RecordValue>
                <span className="font-semibold">{purposeText(data.purpose)}</span>
                <Badge tone={data.kind === 'CHANGE' ? 'brand' : 'neutral'}>{KIND_NAMES[data.kind]}</Badge>
                <Badge tone={data.result === 'DENIED' ? 'brand' : 'neutral'}>{RESULT_NAMES[data.result]}</Badge>
              </RecordValue>
            </Field>
            <Field label="Quién">
              {data.actorId ? (
                <Link to={`/audit?actorId=${encodeURIComponent(data.actorId)}`} className="text-brand underline">
                  {actors.actor(data)}
                </Link>
              ) : (
                actors.actor(data)
              )}
              <span className="block text-sm text-ink-soft">{ACTOR_TYPE_NAMES[data.actorType]}</span>
            </Field>
            <Field label="Sobre qué">
              {resourceText(data.resourceType)}
              <span className="block text-sm break-all text-ink-soft">{data.resourceId}</span>
              <Link to={`/audit/access-report?resourceType=${encodeURIComponent(data.resourceType)}&resourceId=${encodeURIComponent(data.resourceId)}`} className="block text-sm text-brand underline">
                Ver quién accedió a este dato
              </Link>
            </Field>
          </>
        }
        secondary={
          <>
            <Field label="Cuándo ocurrió">{formatMoment(data.occurredAt)}</Field>
            <Field label="Servicio">{producerText(data.producer)}</Field>
            <Field label="Origen">{ORIGIN_NAMES[data.origin]}</Field>
          </>
        }
      />
      <div>
        <Link to="/audit" className={buttonStyles('secondary')}>
          Volver a los registros
        </Link>
      </div>
    </>
  )
}
