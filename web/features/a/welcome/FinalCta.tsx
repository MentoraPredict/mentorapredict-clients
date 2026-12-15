import { Link } from 'react-router'
import { SIGN_IN_PATH } from '@/auth/signInPath'
import { WRAP } from './layout'

export function FinalCta() {
  return (
    <section aria-labelledby="entrar-titulo" className="bg-canvas pb-16 md:pb-24">
      <div className={WRAP}>
        <div className="relative overflow-hidden rounded-dialog bg-linear-to-br from-logo-navy to-brand px-6 py-12 text-center md:px-12 md:py-16">
          <div aria-hidden="true" className="absolute -top-24 -right-16 size-72 rounded-full bg-logo-teal/30 blur-3xl" />
          <div className="relative">
            <h2 id="entrar-titulo" className="text-3xl font-bold text-white md:text-4xl">
              Entre a la plataforma
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-white/85">
              Con la cuenta de su institución, o baje la aplicación que necesite.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to={SIGN_IN_PATH}
                className="inline-flex min-h-12 items-center rounded-control bg-white px-6 font-bold text-logo-navy hover:bg-brand-soft"
              >
                Iniciar sesión
              </Link>
              <a
                href="#aplicaciones"
                className="inline-flex min-h-12 items-center rounded-control border-2 border-white px-6 font-bold text-white hover:bg-white/10"
              >
                Ver las descargas
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
