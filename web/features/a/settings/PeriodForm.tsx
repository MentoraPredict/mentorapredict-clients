import { changeParameter, type Institution } from '@mentorapredict/core/tenant/api'
import { tenantRejection } from '@mentorapredict/core/tenant/modules'
import { addDays, isOrdinaryFiscal, PERIOD_TYPE_NAMES, periodsIssue, today } from '@mentorapredict/core/tenant/periods'
import { useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { SelectField } from '@/components/molecules/SelectField'
import { TextField } from '@/components/molecules/TextField'
import { FailureNotice } from '@/components/molecules/FailureNotice'

interface PeriodFormProps {
  institution: Institution
  /** Called with the text to show once the version was added. */
  onAdded: (message: string) => void
}

const EMPTY = { count: '', type: 'TRIMESTRAL', validFrom: '', supportingDocument: '' }

/** What is wrong with the number of periods as written, if anything. */
function countProblem(text: string, institution: Institution): string | undefined {
  const count = Number(text)
  if (!text.trim() || !Number.isInteger(count)) return 'Escriba cuántos periodos tiene el año lectivo.'
  const issue = periodsIssue(count, institution)
  return issue ? tenantRejection({ code: issue }) : undefined
}

/** Programs the periods of a coming school year: a version that starts after today. */
export function PeriodForm({ institution, onAdded }: PeriodFormProps) {
  const api = useApi()
  const [draft, setDraft] = useState(EMPTY)
  const [asked, setAsked] = useState(false)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState<Extract<ApiResult<unknown>, { ok: false }> | null>(null)

  const earliest = addDays(today(), 1)
  const countError = countProblem(draft.count, institution)
  const dateError = draft.validFrom < earliest ? 'Elija una fecha posterior a hoy.' : undefined

  const set = (field: keyof typeof EMPTY) => (event: { target: { value: string } }) => {
    setDraft((current) => ({ ...current, [field]: event.target.value }))
    setFailed(null)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sending) return
    setAsked(true)
    if (countError || dateError) return
    setSending(true)
    setFailed(null)
    const document = draft.supportingDocument.trim()
    const answer = await changeParameter(api, 'GRADING_PERIODS', {
      value: { count: Number(draft.count), type: draft.type as keyof typeof PERIOD_TYPE_NAMES },
      validFrom: draft.validFrom,
      ...(document && { supportingDocument: document }),
    })
    setSending(false)
    if (!answer.ok) {
      setFailed(answer)
      return
    }
    setDraft(EMPTY)
    setAsked(false)
    onAdded('Versión programada')
  }

  return (
    <section aria-labelledby="period-form" className="flex flex-col gap-3">
      <h2 id="period-form" className="text-xl font-bold">
        Programar un cambio
      </h2>
      {failed && (
        <FailureNotice
          failure={failed.failure}
          {...(failed.failure === 'conflict' && { title: 'No se programó el cambio', body: tenantRejection(failed.body) })}
        />
      )}
      <Card className="max-w-2xl p-6">
        <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
          <TextField
            label="Número de periodos"
            type="number"
            inputMode="numeric"
            min={1}
            max={12}
            value={draft.count}
            onChange={set('count')}
            hint={isOrdinaryFiscal(institution) ? 'Su institución es fiscal ordinaria: trabaja con 3 periodos.' : 'Puede elegir de 2 a 12 periodos.'}
            error={asked ? countError : undefined}
          />
          <SelectField label="Tipo de periodo" value={draft.type} onChange={set('type')}>
            {Object.entries(PERIOD_TYPE_NAMES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Rige desde"
            type="date"
            min={earliest}
            value={draft.validFrom}
            onChange={set('validFrom')}
            hint="Los periodos solo cambian para un año lectivo próximo: la fecha debe ser posterior a hoy."
            error={asked ? dateError : undefined}
          />
          <TextField
            label="Documento de respaldo (opcional)"
            hint="Por ejemplo, el número de la resolución."
            maxLength={200}
            value={draft.supportingDocument}
            onChange={set('supportingDocument')}
          />
          <div>
            <Button type="submit" busy={sending}>
              {sending ? 'Programando…' : 'Programar cambio'}
            </Button>
          </div>
        </form>
      </Card>
    </section>
  )
}
