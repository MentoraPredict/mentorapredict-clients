import type { Integration, IntegrationTest } from '@mentorapredict/core/integrations/api'
import { testTitle } from '@mentorapredict/core/integrations/texts'
import { Alert } from '@/components/molecules/Alert'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import type { Failed } from './parts'

function TestResult({ tested }: { tested: IntegrationTest }) {
  return (
    <Alert tone={tested.ok ? 'success' : 'danger'} focus title={testTitle(tested.ok)}>
      <p>
        {tested.message}
        {tested.latencyMs !== undefined && ` Tardó ${tested.latencyMs} ms.`}
      </p>
    </Alert>
  )
}

/** What just happened to the connection: it was created or saved, it was tested, or something failed. */
export function ConnectionNotices({
  item,
  created,
  saved,
  tested,
  failed,
}: {
  item: Integration
  created: boolean
  /** It was saved and nothing was edited or tested afterwards. */
  saved: boolean
  tested: IntegrationTest | null
  failed: Failed | null
}) {
  return (
    <>
      {created && (
        <Alert tone="success" focus title={`Conexión “${item.name}” creada`}>
          <p>Se creó apagada y sin probar. Pruébela desde «Acciones» y enciéndala cuando esté lista.</p>
        </Alert>
      )}
      {saved && <Alert tone="success" focus title="Cambios guardados" />}
      {tested && <TestResult tested={tested} />}
      {failed && <FailureNotice failure={failed.failure} {...(failed.title ? { title: failed.title } : {})} {...(failed.body ? { body: failed.body } : {})} />}
    </>
  )
}
