import type { InstitutionRole } from '@mentorapredict/core/roles'
import type { LucideIcon } from 'lucide-react-native'
import { accountApp, appPages, availableApps, pageHref } from './apps'

export interface Option {
  href: string
  label: string
  description: string
  icon: LucideIcon
  note?: string
}

/** Without accents or capitals: "sesion" finds "Sesión" (DOC-UXD-02, section 11). */
const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function optionOf(app: Parameters<typeof pageHref>[0], page: Parameters<typeof pageHref>[1]): Option {
  const root = page.path === ''
  const note = !app.pages && app.id !== 'help' ? 'Próximamente' : page.preview ? 'Vista preliminar' : undefined
  return {
    href: pageHref(app, page),
    label: root ? app.label : page.label,
    description: root ? app.description : page.description,
    icon: root ? app.icon : page.icon,
    note,
  }
}

/**
 * The applications and options of a role whose text has every word of the query. It searches only what
 * the application already knows: people and documents need the server.
 */
export function searchOptions(
  role: InstitutionRole,
  query: string,
  idp?: string,
  activeModules: readonly string[] = [],
): Option[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return []

  return [...availableApps(role, activeModules), accountApp].flatMap((app) =>
    appPages(app).flatMap((page) => {
      if (app.path === 'perfil' && page.path === 'contrasena' && idp !== 'propio') return []
      const option = optionOf(app, page)
      const text = plain(`${option.label} ${option.description} ${app.label}`)
      return words.every((word) => text.includes(word)) ? [option] : []
    }),
  )
}
