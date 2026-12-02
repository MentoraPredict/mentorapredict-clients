import { SECTION_INFO } from '@mentorapredict/core/sections'
import { moduleASections } from '@features/a/sections'
import { moduleBSections } from '@features/b/sections'
import { moduleCSections } from '@features/c/sections'
import { CircleQuestionMark, House } from 'lucide-react-native'
import type { ModuleSection, Section } from './types'

/** Sections of the shell, which belongs to module A. */
const shellSections: readonly ModuleSection[] = [
  { id: 'home', icon: House },
  { id: 'help', icon: CircleQuestionMark },
]

export const SECTIONS: readonly Section[] = [
  ...shellSections,
  ...moduleASections,
  ...moduleBSections,
  ...moduleCSections,
].map((section) => ({ ...SECTION_INFO[section.id], ...section }))
