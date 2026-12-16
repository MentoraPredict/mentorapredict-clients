import type { GradingPeriodsType, Institution, ParameterVersion } from './contract'

/** The day of the institution, whatever the time zone of the device. */
const TIME_ZONE = 'America/Guayaquil'

/** Today as YYYY-MM-DD in Ecuador. */
export function today(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now)
}

/** A YYYY-MM-DD moved some days, also as YYYY-MM-DD. */
export function addDays(day: string, days: number): string {
  const moved = new Date(`${day}T00:00:00Z`)
  moved.setUTCDate(moved.getUTCDate() + days)
  return moved.toISOString().slice(0, 10)
}

export const PERIOD_TYPE_NAMES: Record<GradingPeriodsType, string> = {
  BIMESTRAL: 'Bimestral',
  TRIMESTRAL: 'Trimestral',
  QUIMESTRAL: 'Quimestral',
  OTRO: 'Otro',
}

/** The institution is "fiscal ordinaria": the only one that must work with 3 periods. */
export function isOrdinaryFiscal(institution: Pick<Institution, 'funding' | 'educationModel' | 'offerType'>): boolean {
  return (
    institution.funding === 'FISCAL' &&
    (institution.educationModel ?? 'HISPANA') === 'HISPANA' &&
    (institution.offerType ?? 'ORDINARIA') === 'ORDINARIA'
  )
}

/** Why a number of periods does not fit the institution. The codes are those of the service. */
export type PeriodsIssue = 'FUNDING_NOT_REGISTERED' | 'PERIODS_MUST_BE_THREE' | 'PERIODS_OUT_OF_RANGE'

export function periodsIssue(
  count: number,
  institution: Pick<Institution, 'funding' | 'educationModel' | 'offerType'>,
): PeriodsIssue | null {
  if (!institution.funding) return 'FUNDING_NOT_REGISTERED'
  if (isOrdinaryFiscal(institution)) return count === 3 ? null : 'PERIODS_MUST_BE_THREE'
  return count >= 2 && count <= 12 ? null : 'PERIODS_OUT_OF_RANGE'
}

/** What a version is today, for the history. */
export type VersionStatus = 'CURRENT' | 'SCHEDULED' | 'PAST' | 'ARCHIVED'

export function versionStatus(version: ParameterVersion, day: string): VersionStatus {
  if (version.archivedAt) return 'ARCHIVED'
  if (version.validFrom > day) return 'SCHEDULED'
  return version.validUntil && version.validUntil < day ? 'PAST' : 'CURRENT'
}

/**
 * The scheduled versions that the institution could not add today: the funding, the model or the
 * offer changed after they were scheduled. The service does not check them again, so the person must
 * archive them and add a corrected one.
 */
export function incoherentVersions(
  scheduled: readonly ParameterVersion[],
  institution: Pick<Institution, 'funding' | 'educationModel' | 'offerType'>,
): { version: ParameterVersion; issue: PeriodsIssue }[] {
  return scheduled.flatMap((version) => {
    const issue = periodsIssue(version.value.count, institution)
    return issue ? [{ version, issue }] : []
  })
}
