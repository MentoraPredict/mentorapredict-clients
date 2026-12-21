import { readParameterAt, type ParameterVersion } from '@mentorapredict/core/tenant/api'
import { PERIOD_TYPE_NAMES, today } from '@mentorapredict/core/tenant/periods'
import { useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { TextField } from '@/components/molecules/TextField'
import { formatDay, periodsText } from './format'

/** What the service answered about the day that was asked. */
function Answer({ day, result }: { day: string; result: ApiResult<ParameterVersion> }) {
  if (!result.ok) {
    if (result.failure !== 'not-found') return <FailureNotice failure={result.failure} />
    return (
      <Alert tone="warning" focus title="No había periodos definidos en esa fecha">
        <p>La fecha es anterior a la primera versión que guardó la institución.</p>
      </Alert>
    )
  }
  const { value, validFrom, validUntil } = result.data
  return (
    <Alert tone="info" focus title={`El ${formatDay(day)} regían ${periodsText(value.count)} · ${PERIOD_TYPE_NAMES[value.type]}`}>
      <p>
        La versión empezó el {formatDay(validFrom)}
        {validUntil ? ` y terminó el ${formatDay(validUntil)}` : ' y sigue vigente'}.
      </p>
    </Alert>
  )
}

/** What the periods were on a day: the grades of a past year are read with the rules of that year. */
export function PeriodAt() {
  const api = useApi()
  const [day, setDay] = useState(today())
  const [asked, setAsked] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<ApiResult<ParameterVersion> | null>(null)

  async function ask(event: FormEvent) {
    event.preventDefault()
    if (sending || !day) return
    setSending(true)
    setResult(null)
    const answer = await readParameterAt(api, 'GRADING_PERIODS', day)
    setSending(false)
    setAsked(day)
    setResult(answer)
  }

  return (
    <section aria-labelledby="period-at" className="flex flex-col gap-3">
      <h2 id="period-at" className="text-xl font-bold">
        Consultar una fecha
      </h2>
      <Card className="max-w-2xl p-6">
        <form noValidate onSubmit={(event) => void ask(event)} className="flex flex-col gap-5">
          <TextField
            label="Fecha"
            type="date"
            value={day}
            onChange={(event) => setDay(event.target.value)}
            hint="Sirve para saber con cuántos periodos se calificó en un año anterior."
            error={asked === null || day ? undefined : 'Elija una fecha.'}
          />
          <div>
            <Button type="submit" variant="secondary" busy={sending} disabled={!day}>
              {sending ? 'Consultando…' : 'Consultar'}
            </Button>
          </div>
        </form>
      </Card>
      {result && asked && <Answer day={asked} result={result} />}
    </section>
  )
}
