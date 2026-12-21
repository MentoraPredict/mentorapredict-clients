import type { LucideIcon } from 'lucide-react'
import type { ComponentType, LazyExoticComponent } from 'react'

export type ModuleCode = `MOD-${string}`

/** An option of the side bar of an application. */
export interface AppPage {
  /** Path inside the application. An empty text is its first page. */
  path: string
  label: string
  description: string
  icon: LucideIcon
  /** A screen that does not work yet. */
  preview?: boolean
  /** Reached from a button of another screen: it has no option in the side bar. */
  hidden?: boolean
}

export interface Section {
  id: string
  /** First path segment. An empty text is the home page. */
  path: string
  label: string
  description: string
  icon: LucideIcon
  /** Optional module of the plan. Without it the section is not shown (RN-107). */
  requiresModule?: ModuleCode
  /** Screen of the section, loaded on demand. Without it the "coming soon" page is shown. */
  page?: LazyExoticComponent<ComponentType>
  /** Options of its side bar. Without them it only has the summary. */
  pages?: readonly AppPage[]
}
