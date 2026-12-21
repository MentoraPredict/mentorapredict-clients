import type { Integration } from '@mentorapredict/core/integrations/api'
import { KIND_NAMES, PROVIDER_NAMES } from '@mentorapredict/core/integrations/texts'
import { Badge } from '@/components/atoms/Badge'
import { Field } from '@/components/molecules/Field'
import { RecordValue } from '@/components/templates/RecordSheet'
import { formatMoment } from './format'
import { EnabledBadge, StatusBadge } from './parts'

/** The column of the sheet with what the person does not write. */
export function ConnectionFacts({ item }: { item: Integration }) {
  return (
    <>
      <Field label="Tipo">
        <RecordValue>
          <Badge>{KIND_NAMES[item.kind]}</Badge>
        </RecordValue>
      </Field>
      <Field label="Proveedor">
        <RecordValue>{PROVIDER_NAMES[item.provider]}</RecordValue>
      </Field>
      <Field label="Estado">
        <RecordValue>
          <StatusBadge status={item.status} />
        </RecordValue>
      </Field>
      <Field label="Funcionamiento">
        <RecordValue>
          <EnabledBadge enabled={item.enabled} />
        </RecordValue>
      </Field>
      <Field label="Última prueba" empty="Todavía no se probó">
        {item.lastTest && (
          <RecordValue>
            {formatMoment(item.lastTest.testedAt)}. {item.lastTest.message}
          </RecordValue>
        )}
      </Field>
      <Field label="Actualizada">
        <RecordValue>{formatMoment(item.updatedAt)}</RecordValue>
      </Field>
    </>
  )
}
