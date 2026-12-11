import { describe, expect, it } from 'vitest'
import { ROLE_NAVIGATION, sectionsOfRole } from './navigation'
import { INSTITUTION_ROLES, type BaseRole } from './roles'
import { SECTION_INFO, type SectionId, type SectionInfo } from './sections'

const catalogue = (Object.entries(SECTION_INFO) as [SectionId, SectionInfo][]).map(([id, info]) => ({ id, ...info }))

describe('sections', () => {
  it('gives every role a navigation that starts at home and keeps the help', () => {
    for (const role of Object.keys(INSTITUTION_ROLES) as BaseRole[]) {
      const ids = ROLE_NAVIGATION[role].sections
      expect(ids[0]).toBe('home')
      expect(ids.at(-1)).toBe('help')
      expect(ids.every((id) => id in SECTION_INFO)).toBe(true)
    }
  })

  it('does not repeat a path', () => {
    const paths = catalogue.map((section) => section.path)
    expect(new Set(paths).size).toBe(paths.length)
  })

  it('hides the sections of an optional module that is not active', () => {
    const ids = (modules: string[]) => sectionsOfRole(catalogue, 'ADM', modules).map((section) => section.id)
    expect(ids([])).not.toContain('billing')
    expect(ids(['MOD-09'])).toContain('billing')
  })
})
