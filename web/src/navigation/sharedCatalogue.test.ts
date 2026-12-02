/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { ROLE_COLORS } from '@mentorapredict/core/role-colors'
import { SECTION_INFO } from '@mentorapredict/core/sections'
import { describe, expect, it } from 'vitest'
import { SECTIONS } from './catalog'

// The mobile application takes these from the shared package.
describe('shared catalogue', () => {
  it('has the same sections as the web', () => {
    const web = Object.fromEntries(
      SECTIONS.map(({ id, path, label, description, requiresModule }) => [
        id,
        { path, label, description, ...(requiresModule && { requiresModule }) },
      ]),
    )
    expect(web).toEqual(SECTION_INFO)
  })

  it('has the same role colours as the style sheet of the web', () => {
    const css = readFileSync('src/styles/index.css', 'utf8')
    for (const [role, { main, soft }] of Object.entries(ROLE_COLORS))
      expect(css).toContain(`[data-role='${role}'] { --role: ${main}; --role-soft: ${soft}; }`)
  })
})
