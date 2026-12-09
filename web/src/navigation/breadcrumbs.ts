import { messages } from '@/i18n/es-EC'
import { appPages, currentApp } from './apps'
import type { Section } from './types'

export interface Crumb {
  label: string
  /** Without it, the level is the current page. */
  to?: string
}

// Screens of the shell that are not an option of a side bar.
const ALONE: Record<string, string> = { '/notificaciones': messages.notifications.title }
const OTHERS: Record<string, string> = { '/perfil/contrasena': 'Cambiar contraseña' }

/**
 * Levels of an address after the home page, which is not included. `detail` is the name that a screen
 * gives to what it shows, such as one classroom. An empty list means that there is nothing to show.
 */
export function breadcrumbs(pathname: string, sections: readonly Section[], detail: string | null): Crumb[] {
  const address = pathname.replace(/\/+$/, '')
  const alone = ALONE[address]
  if (alone) return [{ label: alone }]

  const app = currentApp(address || '/', sections)
  if (!app) return []
  const path = address.split('/').slice(2).join('/')
  if (path === '') return [{ label: app.label }]

  const label = OTHERS[address] ?? appPages(app).find((page) => page.path === path)?.label ?? detail
  const parent = { label: app.label, to: `/${app.path}` }
  return label ? [parent, { label }] : [parent]
}
