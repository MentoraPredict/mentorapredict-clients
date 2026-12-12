import { ClipboardList, IdCard, Mail, UserRound } from 'lucide-react'
import type { AppPage, Section } from './types'

/** The account of the signed-in person. Every role has it, and it is not in the launcher. */
const accountApp: Section = {
  id: 'account',
  path: 'perfil',
  label: 'Mi cuenta',
  description: 'Sus datos y su correo.',
  icon: UserRound,
  pages: [
    { path: '', label: 'Mi perfil', description: 'Datos de su sesión.', icon: IdCard },
    { path: 'correo', label: 'Cambiar el correo', description: 'El correo de su cuenta.', icon: Mail, preview: true },
  ],
}

export const appPages = (app: Section): readonly AppPage[] =>
  app.pages ?? [{ path: '', label: 'Resumen', description: app.description, icon: ClipboardList }]

/**
 * The application that an address belongs to, among the ones of the active role. The home page is
 * the launcher: it is not inside any application.
 */
export function currentApp(pathname: string, sections: readonly Section[]): Section | null {
  const segment = pathname.split('/')[1] ?? ''
  if (segment === '') return null
  if (segment === accountApp.path) return accountApp
  // A path of another role has no side bar: the page says that there is no permission.
  return sections.find((section) => section.path === segment) ?? null
}
