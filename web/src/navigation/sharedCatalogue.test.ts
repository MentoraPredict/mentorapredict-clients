/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { ROLE_COLORS } from '@mentorapredict/core/role-colors'
import { SECTION_INFO, type SectionInfo } from '@mentorapredict/core/sections'
import { describe, expect, it } from 'vitest'
import { SECTIONS } from './catalog'

// The mobile application takes these from the shared package.
describe('shared catalogue', () => {
  it('has the same sections as the web, each with its own address', () => {
    const texts = ({ label, description, requiresModule }: SectionInfo) => ({
      label,
      description,
      ...(requiresModule && { requiresModule }),
    })
    const web = Object.fromEntries(SECTIONS.map((section) => [section.id, texts(section)]))
    const shared = Object.entries(SECTION_INFO).map(([id, info]) => [id, texts(info)])
    // The addresses differ: the web names its routes in English and the mobile application does not yet.
    expect(web).toEqual(Object.fromEntries(shared))
  })

  it('has the same role colours as the style sheet of the web', () => {
    const css = readFileSync('src/styles/index.css', 'utf8')
    for (const [role, { main, soft }] of Object.entries(ROLE_COLORS))
      expect(css).toContain(`[data-role='${role}'] { --role: ${main}; --role-soft: ${soft}; }`)
  })
})
