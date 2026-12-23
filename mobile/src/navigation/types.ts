import type { SectionId, SectionInfo } from '@mentorapredict/core/sections'
import type { LucideIcon } from 'lucide-react-native'
import type { ComponentType } from 'react'

/** An option of an application: an entry of its side rail. */
export interface AppPage {
  /** Path inside the application. An empty text is its first page. */
  path: string
  label: string
  description: string
  icon: LucideIcon
  /** Without it the "coming soon" screen is shown. */
  screen?: ComponentType
  /** A detail screen for `/app/<id>`, opened from the root page of the application. */
  detail?: ComponentType<{ id: string }>
  /** A screen that does not work yet. */
  preview?: boolean
}

/** What a module adds to a section of the shared catalogue. */
export interface ModuleSection {
  id: SectionId
  icon: LucideIcon
  pages?: readonly AppPage[]
  /** Not offered on a phone: the person uses the web. */
  webOnly?: boolean
}

export type Section = SectionInfo & ModuleSection
