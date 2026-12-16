import { describe, expect, it } from 'vitest'
import type { Institution, ParameterVersion } from './contract'
import { addDays, incoherentVersions, isOrdinaryFiscal, periodsIssue, today, versionStatus } from './periods'
import { missingForRegistration } from './registration'

const version = (count: number, validFrom: string, rest: Partial<ParameterVersion> = {}): ParameterVersion => ({
  code: 'GRADING_PERIODS',
  value: { count, type: 'OTRO' },
  validFrom,
  createdAt: '2026-01-01T12:00:00Z',
  ...rest,
})

const institution = (rest: Partial<Institution> = {}): Institution => ({ id: 'id', name: 'Unidad', status: 'ACTIVE', ...rest })

describe('days', () => {
  it('tells today in Ecuador, whatever the hour of the world', () => {
    // 03:00 UTC is still the day before in Ecuador, which is five hours behind.
    expect(today(new Date('2026-12-12T03:00:00Z'))).toBe('2026-12-11')
    expect(today(new Date('2026-12-12T05:00:00Z'))).toBe('2026-12-12')
  })

  it('moves a day across the end of a month and of a year', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
  })
})

describe('periods that suit an institution', () => {
  it('asks a fiscal ordinary institution for 3, and counts a missing model or offer as the usual', () => {
    expect(isOrdinaryFiscal({ funding: 'FISCAL' })).toBe(true)
    expect(isOrdinaryFiscal({ funding: 'FISCAL', educationModel: 'INTERCULTURAL_BILINGUE' })).toBe(false)
    expect(isOrdinaryFiscal({ funding: 'FISCAL', offerType: 'EXTRAORDINARIA' })).toBe(false)
    expect(isOrdinaryFiscal({ funding: 'PARTICULAR' })).toBe(false)
    expect(periodsIssue(3, { funding: 'FISCAL' })).toBeNull()
    expect(periodsIssue(2, { funding: 'FISCAL' })).toBe('PERIODS_MUST_BE_THREE')
  })

  it('lets any other institution choose from 2 to 12, and needs the funding to know', () => {
    expect(periodsIssue(2, { funding: 'PARTICULAR' })).toBeNull()
    expect(periodsIssue(12, { funding: 'MUNICIPAL' })).toBeNull()
    expect(periodsIssue(1, { funding: 'PARTICULAR' })).toBe('PERIODS_OUT_OF_RANGE')
    expect(periodsIssue(13, { funding: 'PARTICULAR' })).toBe('PERIODS_OUT_OF_RANGE')
    expect(periodsIssue(3, {})).toBe('FUNDING_NOT_REGISTERED')
  })

  it('finds the scheduled versions that the institution could not add today', () => {
    const scheduled = [version(4, '2027-09-01'), version(3, '2028-09-01')]
    expect(incoherentVersions(scheduled, { funding: 'PARTICULAR' })).toEqual([])
    expect(incoherentVersions(scheduled, { funding: 'FISCAL' })).toEqual([{ version: scheduled[0], issue: 'PERIODS_MUST_BE_THREE' }])
  })
})

describe('state of a version', () => {
  it('tells which one rules, which is scheduled, which is over and which was archived', () => {
    const day = '2026-12-12'
    expect(versionStatus(version(3, '2026-09-01'), day)).toBe('CURRENT')
    expect(versionStatus(version(3, '2026-09-01', { validUntil: '2026-12-12' }), day)).toBe('CURRENT')
    expect(versionStatus(version(3, '2025-09-01', { validUntil: '2026-08-31' }), day)).toBe('PAST')
    expect(versionStatus(version(3, '2027-09-01'), day)).toBe('SCHEDULED')
    expect(versionStatus(version(3, '2027-09-01', { archivedAt: '2026-12-01T12:00:00Z' }), day)).toBe('ARCHIVED')
  })
})

describe('registration of the institution', () => {
  it('says what is missing until the institution is registered', () => {
    expect(missingForRegistration(institution())).toEqual(['código AMIE', 'sostenimiento', 'régimen', 'distrito', 'zona'])
    expect(missingForRegistration(institution({ amie: '17H00001', funding: 'FISCAL', regime: 'SIERRA_AMAZONIA', area: 'URBANA' }))).toEqual(['distrito'])
    expect(missingForRegistration(institution({ registeredAt: '2026-12-12T12:00:00Z' }))).toEqual([])
  })
})
