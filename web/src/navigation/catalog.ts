import { CircleHelp, House } from 'lucide-react'
import { moduleASections } from '@features/a/sections'
import { moduleBSections } from '@features/b/sections'
import { moduleCSections } from '@features/c/sections'
import type { Section } from './types'

/** Sections of the shell, which belongs to module A. */
const shellSections = [
  { id: 'home', path: '', label: 'Inicio', description: 'Sus aplicaciones.', icon: House },
  { id: 'help', path: 'ayuda', label: 'Ayuda', description: 'Manuales y soporte.', icon: CircleHelp },
] as const satisfies readonly Section[]

const allSections = [...shellSections, ...moduleASections, ...moduleBSections, ...moduleCSections]

export type SectionId = (typeof allSections)[number]['id']

/** Single catalogue of sections (DOC-UXD-04, section 3). */
export const SECTIONS: readonly (Section & { id: SectionId })[] = allSections
