import type { Institution } from './contract'

/**
 * Data that the institution needs before it is registered (HU-TEN-001). The name is there from the
 * installation, and the education model and the offer type are optional: they count as HISPANA and
 * ORDINARIA.
 */
const REQUIRED: readonly { field: keyof Institution; label: string }[] = [
  { field: 'amie', label: 'código AMIE' },
  { field: 'funding', label: 'sostenimiento' },
  { field: 'regime', label: 'régimen' },
  { field: 'district', label: 'distrito' },
  { field: 'area', label: 'zona' },
]

/** What is still missing so that the institution is registered, in words. Empty once it is. */
export function missingForRegistration(institution: Institution): string[] {
  if (institution.registeredAt) return []
  return REQUIRED.filter(({ field }) => !institution[field]).map(({ label }) => label)
}
