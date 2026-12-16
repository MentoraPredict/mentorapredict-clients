import { CircleCheck } from 'lucide-react'
import { Link } from 'react-router'
import { SIGN_IN_PATH } from '@/auth/signInPath'
import { WRAP } from './layout'
import { primaryLink, secondaryLink } from './linkStyles'
import { PhonePreview } from './PhonePreview'
import { ProductMockup } from './ProductMockup'

const POINTS = ['Con los motivos a la vista', 'Siempre revisada por una persona', 'Pensada para datos de menores']

export function Hero() {
  return (
    <section aria-labelledby="bienvenida-titulo" className="relative overflow-hidden border-b border-line bg-sheet">
      {/* Decoration only. */}
      <div aria-hidden="true" className="absolute -top-40 -right-24 size-[34rem] rounded-full bg-logo-teal/15 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-48 -left-24 size-[28rem] rounded-full bg-brand/10 blur-3xl" />
      <div className={`${WRAP} relative grid items-center gap-14 py-14 md:grid-cols-[0.9fr_1.1fr] md:py-24`}>
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-logo-teal/40 bg-logo-teal/10 px-3 py-1 text-sm font-bold text-logo-navy">
            <span aria-hidden="true" className="size-2 rounded-full bg-logo-teal" />
            En desarrollo · Proyecto académico
          </span>
          <h1 id="bienvenida-titulo" className="mt-5 text-4xl leading-[1.1] font-extrabold tracking-tight text-logo-navy md:text-5xl lg:text-6xl">
            Las señales ya están en el aula. Véalas a tiempo.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-ink-soft">
            MentoraPredict reúne el trabajo diario de una institución de educación básica y bachillerato, y ayuda a docentes
            y consejería a notar el riesgo de abandono mientras todavía se puede actuar.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={SIGN_IN_PATH} className={primaryLink}>
              Iniciar sesión
            </Link>
            <a href="#aplicaciones" className={secondaryLink}>
              Ver las aplicaciones
            </a>
          </div>
          <ul className="mt-8 grid gap-2 text-sm font-semibold text-ink">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2">
                <CircleCheck className="size-5 text-logo-teal" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <figure className="relative pb-6 md:pb-10 md:pl-0">
          <ProductMockup />
          <PhonePreview className="absolute -right-2 -bottom-2 hidden sm:block md:-right-4" />
          <figcaption className="mt-4 text-sm text-ink-soft sm:max-w-[60%]">
            Ilustración de la alerta temprana en la web y del inicio de la aplicación móvil, con datos inventados.
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
