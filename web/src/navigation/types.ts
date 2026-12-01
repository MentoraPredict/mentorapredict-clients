import type { LucideIcon } from 'lucide-react'
import type { ComponentType, LazyExoticComponent } from 'react'

export type ModuleCode = `MOD-${string}`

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
}
