import { messages } from '@/i18n/es-EC'
import { withoutTrailingSlashes } from '@mentorapredict/core/text'
import { appPages, currentApp } from './apps'
import type { Section } from './types'

export interface Crumb {
  label: string
  /** Without it, the level is the current page. */
  to?: string
}

// Screens of the shell that are not an option of a side bar.
const ALONE: Record<string, string> = { '/notifications': messages.notifications.title }
const OTHERS: Record<string, string> = { '/profile/password': 'Cambiar contraseña' }

/**
 * Levels of an address after the home page, which is not included. `detail` is the name that a screen
 * gives to what it shows, such as one classroom. An empty list means that there is nothing to show.
 */
export function breadcrumbs(pathname: string, sections: readonly Section[], detail: string | null): Crumb[] {
  const address = withoutTrailingSlashes(pathname)
  const alone = ALONE[address]
  if (alone) return [{ label: alone }]

  const app = currentApp(address || '/', sections)
  if (!app) return []
  const path = address.split('/').slice(2).join('/')
  if (path === '') return [{ label: app.label }]

  const parent = { label: app.label, to: `/${app.path}` }
  const pages = appPages(app)
  const own = OTHERS[address] ?? pages.find((page) => page.path === path)?.label
  if (own) return [parent, { label: own }]

  // Something inside an option, such as one role inside "Roles": the option is a level of its own.
  const segments = path.split('/')
  for (let size = segments.length - 1; size >= 1; size -= 1) {
    const prefix = segments.slice(0, size).join('/')
    const option = pages.find((page) => page.path === prefix)
    if (option) return detail ? [parent, { label: option.label, to: `/${app.path}/${prefix}` }, { label: detail }] : [parent, { label: option.label, to: `/${app.path}/${prefix}` }]
  }
  return detail ? [parent, { label: detail }] : [parent]
}
