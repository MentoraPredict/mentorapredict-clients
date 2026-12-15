import {
  archiveParameterVersion,
  type Institution,
  type ParameterVersion,
} from '@mentorapredict/core/tenant/api'
import { tenantRejection } from '@mentorapredict/core/tenant/modules'
import { incoherentVersions, PERIOD_TYPE_NAMES } from '@mentorapredict/core/tenant/periods'
import { useState } from 'react'
import { Link } from 'react-router'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { formatDay, periodsText } from './format'

const describe = (version: ParameterVersion) => `${periodsText(version.value.count)} · ${PERIOD_TYPE_NAMES[version.value.type]}`

interface PeriodScheduledProps {
  institution: Institution
  scheduled: readonly ParameterVersion[]
  /** Called with the text to show once a version was archived. */
  onArchived: (message: string) => void
}

/** What starts in the future, and the alert for what no longer fits the institution. */
export function PeriodScheduled({ institution, scheduled, onArchived }: PeriodScheduledProps) {
  const api = useApi()
  const [sending, setSending] = useState<string | null>(null)
  const [failed, setFailed] = useState<Extract<ApiResult<unknown>, { ok: false }> | null>(null)
  // Without the funding nothing can be compared: the person must register it first.
  const incoherent = institution.funding ? incoherentVersions(scheduled, institution) : []
  const wrong = new Set(incoherent.map(({ version }) => version.validFrom))

  async function archive(version: ParameterVersion) {
    setSending(version.validFrom)
    setFailed(null)
    const answer = await archiveParameterVersion(api, version.code, version.validFrom)
    setSending(null)
    if (!answer.ok) {
      setFailed(answer)
      return
    }
    onArchived(`Versión archivada: la que empezaba el ${formatDay(version.validFrom)}`)
  }

  return (
    <section aria-labelledby="period-scheduled" className="flex flex-col gap-3">
      <h2 id="period-scheduled" className="text-xl font-bold">
        Programadas
      </h2>
      {!institution.funding && (
        <Alert tone="warning" title="Falta el sostenimiento de la institución">
          <p>Sin él no se sabe qué periodos le corresponden, ni se puede programar un cambio.</p>
          <Link to="/settings" className="font-semibold text-brand underline">
            Registrar el sostenimiento
          </Link>
        </Alert>
      )}
      {incoherent.map(({ version, issue }) => (
        <Alert key={version.validFrom} tone="warning" title={`La versión del ${formatDay(version.validFrom)} ya no corresponde a la institución`}>
          <p>
            Tiene {periodsText(version.value.count)}. {tenantRejection({ code: issue })} El sostenimiento, el modelo o la oferta cambiaron
            después de programarla: archívela y programe otra.
          </p>
        </Alert>
      ))}
      {failed && (
        <FailureNotice
          failure={failed.failure}
          {...(failed.failure === 'conflict' && { title: 'No se archivó la versión', body: tenantRejection(failed.body) })}
        />
      )}
      {scheduled.length === 0 ? (
        <p className="text-ink-soft">No hay cambios programados.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {scheduled.map((version) => (
            <li key={version.validFrom}>
              <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold">
                    Desde el {formatDay(version.validFrom)}
                    {wrong.has(version.validFrom) && <span className="ml-2 text-warning">· No corresponde</span>}
                  </p>
                  <p className="text-ink-soft">{describe(version)}</p>
                  {version.supportingDocument && <p className="text-sm text-ink-soft">Respaldo: {version.supportingDocument}</p>}
                </div>
                <Button
                  variant="secondary"
                  aria-label={`Archivar la versión que empieza el ${formatDay(version.validFrom)}`}
                  busy={sending === version.validFrom}
                  disabled={sending !== null}
                  onClick={() => void archive(version)}
                >
                  Archivar
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
