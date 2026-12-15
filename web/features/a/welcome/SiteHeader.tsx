import { Menu } from 'lucide-react'
import { Link } from 'react-router'
import { SIGN_IN_PATH } from '@/auth/signInPath'
import { Logo } from '@/components/atoms/Logo'
import { WRAP } from './layout'
import { primaryLink } from './linkStyles'

export const SECTIONS = [
  ['#plataforma', 'Plataforma'],
  ['#como-funciona', 'Cómo funciona'],
  ['#personas', 'Para quién'],
  ['#aplicaciones', 'Aplicaciones'],
  ['#preguntas', 'Preguntas'],
] as const

const NAV_LINK = 'inline-flex min-h-11 items-center rounded-control px-3 font-semibold text-ink hover:text-brand'

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-sheet/90 backdrop-blur">
      <div className={`${WRAP} flex min-h-17 items-center justify-between gap-4`}>
        <Link to="/welcome" aria-label="MentoraPredict, inicio de la presentación">
          <Logo />
        </Link>
        <nav aria-label="Secciones" className="hidden items-center md:flex">
          {SECTIONS.map(([href, label]) => (
            <a key={href} href={href} className={NAV_LINK}>
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link to={SIGN_IN_PATH} className={`${primaryLink} min-h-11`}>
            Iniciar sesión
          </Link>
          {/* On a small screen the sections open from a menu: the page needs no script of its own for it. */}
          <details className="relative md:hidden">
            <summary
              aria-label="Secciones de la página"
              className="flex size-11 cursor-pointer list-none items-center justify-center rounded-control border border-line [&::-webkit-details-marker]:hidden"
            >
              <Menu className="size-5" aria-hidden="true" />
            </summary>
            <nav
              aria-label="Secciones, en el menú"
              className="absolute right-0 mt-2 grid w-56 rounded-card border border-line bg-sheet p-2 shadow-xl"
            >
              {SECTIONS.map(([href, label]) => (
                <a key={href} href={href} className={NAV_LINK}>
                  {label}
                </a>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  )
}
