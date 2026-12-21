import {
  getInstitution,
  getParameterHistory,
  listParameters,
  type Institution,
  type Parameter,
  type ParameterVersion,
} from '@mentorapredict/core/tenant/api'
import { PERIOD_TYPE_NAMES, today } from '@mentorapredict/core/tenant/periods'
import { useCallback, useState } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiClient, ApiResult } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { usePageTitle } from '@/pages/usePageTitle'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { formatDay, periodsText } from './format'
import { PeriodAt } from './PeriodAt'
import { PeriodForm } from './PeriodForm'
import { PeriodHistory } from './PeriodHistory'
import { PeriodScheduled } from './PeriodScheduled'

interface PeriodsData {
  parameter: Parameter | undefined
  institution: Institution
  history: ParameterVersion[]
}

/** The three answers that the screen needs, or the first one that failed. */
async function loadPeriods(api: ApiClient): Promise<ApiResult<PeriodsData>> {
  const [parameters, institution, history] = await Promise.all([
    listParameters(api),
    getInstitution(api),
    getParameterHistory(api, 'GRADING_PERIODS'),
  ])
  if (!parameters.ok) return parameters
  if (!institution.ok) return institution
  if (!history.ok) return history
  return {
    ok: true,
    status: 200,
    data: {
      parameter: parameters.data.parameters.find((item) => item.code === 'GRADING_PERIODS'),
      institution: institution.data,
      history: history.data.versions,
    },
  }
}

function PeriodsContent({ data, onChanged }: { data: PeriodsData; onChanged: (message: string) => void }) {
  const { parameter, institution, history } = data
  const current = parameter?.current
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <section aria-labelledby="period-current" className="flex flex-col gap-3">
        <h2 id="period-current" className="text-xl font-bold">
          Vigente
        </h2>
        <Card className="p-4">
          {current ? (
            <>
              <p className="text-lg font-semibold">
                {periodsText(current.value.count)} · {PERIOD_TYPE_NAMES[current.value.type]}
              </p>
              <p className="text-ink-soft">Rige desde el {formatDay(current.validFrom)}.</p>
            </>
          ) : (
            <p className="text-ink-soft">No hay una versión vigente.</p>
          )}
        </Card>
      </section>
      <PeriodScheduled institution={institution} scheduled={parameter?.scheduled ?? []} onArchived={onChanged} />
      <PeriodForm institution={institution} onAdded={onChanged} />
      <PeriodAt />
      <PeriodHistory versions={history} today={today()} />
    </div>
  )
}

export default function PeriodsPage() {
  usePageTitle('Periodos de calificación')
  const api = useApi()
  const load = useCallback(() => loadPeriods(api), [api])
  const { result, reload } = useQuery(load)
  const [notice, setNotice] = useState<string | null>(null)

  const changed = (message: string) => {
    setNotice(message)
    reload()
  }

  return (
    <>
      <PageHeader
        title="Periodos de calificación"
        lead="Cuántos periodos tiene el año lectivo y de qué tipo. Un cambio nunca modifica una versión anterior: se programa para un año lectivo próximo."
      />
      {notice && <Alert tone="success" focus title={notice} />}
      {!result && <LoadingBlock label="Cargando los periodos de calificación…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && <PeriodsContent data={result.data} onChanged={changed} />}
    </>
  )
}
