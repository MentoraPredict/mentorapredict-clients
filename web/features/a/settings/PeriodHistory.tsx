import type { ParameterVersion } from '@mentorapredict/core/tenant/api'
import { PERIOD_TYPE_NAMES, versionStatus, type VersionStatus } from '@mentorapredict/core/tenant/periods'
import { Badge } from '@/components/atoms/Badge'
import { Card } from '@/components/atoms/Card'
import { formatDay, formatInstant, periodsText } from './format'

const STATUS_NAMES: Record<VersionStatus, string> = {
  CURRENT: 'Vigente',
  SCHEDULED: 'Programada',
  PAST: 'Anterior',
  ARCHIVED: 'Archivada',
}

/** Every version, the newest first, with the archived ones: nothing that was decided is erased. */
export function PeriodHistory({ versions, today }: { versions: readonly ParameterVersion[]; today: string }) {
  const ordered = [...versions].reverse()
  return (
    <section aria-labelledby="period-history" className="flex flex-col gap-3">
      <h2 id="period-history" className="text-xl font-bold">
        Historial de versiones
      </h2>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <caption className="sr-only">Versiones de los periodos de calificación, de la más nueva a la más antigua</caption>
          <thead className="border-b border-line text-ink-soft">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Rige desde</th>
              <th scope="col" className="px-4 py-3 font-semibold">Hasta</th>
              <th scope="col" className="px-4 py-3 font-semibold">Periodos</th>
              <th scope="col" className="px-4 py-3 font-semibold">Estado</th>
              <th scope="col" className="px-4 py-3 font-semibold">Respaldo</th>
              <th scope="col" className="px-4 py-3 font-semibold">Registrada</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((version) => {
              const status = versionStatus(version, today)
              return (
                <tr key={`${version.validFrom}-${version.createdAt}`} className="border-b border-line last:border-0">
                  <th scope="row" className="px-4 py-3 font-semibold">{formatDay(version.validFrom)}</th>
                  <td className="px-4 py-3">{version.validUntil ? formatDay(version.validUntil) : '—'}</td>
                  <td className="px-4 py-3">
                    {periodsText(version.value.count)} · {PERIOD_TYPE_NAMES[version.value.type]}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={status === 'CURRENT' ? 'brand' : 'neutral'}>{STATUS_NAMES[status]}</Badge>
                    {version.archivedAt && <p className="mt-1 text-xs text-ink-soft">el {formatInstant(version.archivedAt)}</p>}
                  </td>
                  <td className="px-4 py-3">{version.supportingDocument ?? '—'}</td>
                  <td className="px-4 py-3">{formatInstant(version.createdAt)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Card>
    </section>
  )
}
