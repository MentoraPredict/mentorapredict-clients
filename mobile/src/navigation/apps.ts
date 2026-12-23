import { sectionsOfRole } from '@mentorapredict/core/navigation'
import type { InstitutionRole } from '@mentorapredict/core/roles'
import { ClipboardList, IdCard, KeyRound, Mail, UserRound } from 'lucide-react-native'
import { ChangeEmailScreen } from '@/screens/ChangeEmailScreen'
import { ChangePasswordScreen } from '@/screens/ChangePasswordScreen'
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
    { path: '', label: 'Mi perfil', description: 'Datos de su sesión.', icon: IdCard, screen: ProfileScreen },
    { path: 'contrasena', label: 'Cambiar contraseña', description: 'La contraseña de su cuenta local.', icon: KeyRound, screen: ChangePasswordScreen },
    { path: 'correo', label: 'Cambiar el correo', description: 'El correo de su cuenta.', icon: Mail, screen: ChangeEmailScreen, preview: true },
  ],
}

/** Applications of a role on a phone, without the home page. */
export const appsOfRole = (role: InstitutionRole, activeModules: readonly string[] = []) =>
  sectionsOfRole(SECTIONS, role, activeModules).filter((section) => section.path !== '' && !section.webOnly)

/** The ones that have screens: another application appears when its module adds them. */
export const availableApps = (role: InstitutionRole, activeModules: readonly string[] = []) =>
  appsOfRole(role, activeModules).filter((app) => app.pages)

export const appPages = (app: Section): readonly AppPage[] =>
  app.pages ?? [{ path: '', label: 'Resumen', description: app.description, icon: ClipboardList }]

export type Destination =
  | { kind: 'page'; app: Section; page: AppPage }
  /** A detail screen of a root page, with the identifier of the address. */
  | { kind: 'detail'; app: Section; page: AppPage; id: string }
  /** The address exists, but not for this role or not on a phone. */
  | { kind: 'forbidden' }
  | { kind: 'unknown' }

export function resolveDestination(
  segments: readonly string[],
  role: InstitutionRole,
  activeModules: readonly string[] = [],
): Destination {
  const [first = '', second = '', ...rest] = segments
  const app = first === accountApp.path ? accountApp : appsOfRole(role, activeModules).find((section) => section.path === first)
  if (!app) return { kind: SECTIONS.some((section) => section.path === first) ? 'forbidden' : 'unknown' }
  const pages = appPages(app)
  const page = pages.find((candidate) => candidate.path === second)
  if (page && rest.length === 0) return { kind: 'page', app, page }
  const root = pages.find((candidate) => candidate.path === '')
  return !page && second && rest.length === 0 && root?.detail
    ? { kind: 'detail', app, page: root, id: second }
    : { kind: 'unknown' }
}

export const pageHref = (app: Section, page: AppPage) => (page.path ? `/${app.path}/${page.path}` : `/${app.path}`)
