import { Link } from 'react-router'
import { SIGN_IN_PATH } from '@/auth/signInPath'
import { Logo } from '@/components/atoms/Logo'
import { WRAP } from './layout'
import { SECTIONS } from './SiteHeader'

const LINK = 'inline-flex min-h-9 items-center text-ink-soft hover:text-brand'

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-sheet py-12">
      <div className={`${WRAP} grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]`}>
        <div className="grid content-start gap-3">
          <Logo />
          <p className="max-w-sm text-sm text-ink-soft">
            Gestión escolar con alerta temprana para instituciones de educación básica y bachillerato.
          </p>
        </div>
        <nav aria-label="Secciones, al pie" className="grid content-start">
          <p className="mb-1 text-sm font-bold text-logo-navy">En esta página</p>
          {SECTIONS.map(([href, label]) => (
            <a key={href} href={href} className={LINK}>
              {label}
            </a>
          ))}
        </nav>
        <nav aria-label="Proyecto" className="grid content-start">
          <p className="mb-1 text-sm font-bold text-logo-navy">Proyecto</p>
          <Link to={SIGN_IN_PATH} className={LINK}>
            Iniciar sesión
          </Link>
          <a href="https://github.com/MentoraPredict/mentorapredict-clients" className={LINK}>
            Código de las aplicaciones
          </a>
        </nav>
      </div>
      <div className={`${WRAP} mt-10 border-t border-line pt-6 text-sm text-ink-soft`}>
        Proyecto académico de la Universidad Central del Ecuador (Programación Distribuida). No es un producto comercial.
      </div>
    </footer>
  )
}
