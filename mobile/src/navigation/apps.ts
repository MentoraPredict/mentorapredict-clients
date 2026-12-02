import { sectionsOfRole } from '@mentorapredict/core/navigation'
import type { InstitutionRole } from '@mentorapredict/core/roles'
import { ClipboardList, IdCard, Mail, UserRound } from 'lucide-react-native'
import { ChangeEmailScreen } from '@/screens/ChangeEmailScreen'
import { ProfileScreen } from '@/screens/ProfileScreen'
import { SECTIONS } from './catalog'
import type { AppPage, Section } from './types'

/** The account of the signed-in person. Every role has it, and it is not in the launcher. */
export const accountApp: Section = {
  id: 'home',
  path: 'perfil',
  label: 'Mi cuenta',
  description: 'Sus datos y su correo.',
  icon: UserRound,
  pages: [
    { path: '', label: 'Mi perfil', short: 'Perfil', description: 'Datos de su sesión.', icon: IdCard, screen: ProfileScreen },
    { path: 'correo', label: 'Cambiar el correo', short: 'Correo', description: 'El correo de su cuenta.', icon: Mail, screen: ChangeEmailScreen, preview: true },
  ],
}

/** Applications of a role on a phone, without the home page. */
export const appsOfRole = (role: InstitutionRole) =>
  sectionsOfRole(SECTIONS, role, []).filter((section) => section.path !== '' && !section.webOnly)

export const appPages = (app: Section): readonly AppPage[] =>
  app.pages ?? [{ path: '', label: 'Resumen', short: 'Resumen', description: app.description, icon: ClipboardList }]

export type Destination =
  | { kind: 'page'; app: Section; page: AppPage }
  /** The address exists, but not for this role or not on a phone. */
  | { kind: 'forbidden' }
  | { kind: 'unknown' }

export function resolveDestination(segments: readonly string[], role: InstitutionRole): Destination {
  const [first = '', second = '', ...rest] = segments
  const app = first === accountApp.path ? accountApp : appsOfRole(role).find((section) => section.path === first)
  if (!app) return { kind: SECTIONS.some((section) => section.path === first) ? 'forbidden' : 'unknown' }
  const page = appPages(app).find((candidate) => candidate.path === second)
  return page && rest.length === 0 ? { kind: 'page', app, page } : { kind: 'unknown' }
}

export const pageHref = (app: Section, page: AppPage) => (page.path ? `/${app.path}/${page.path}` : `/${app.path}`)
