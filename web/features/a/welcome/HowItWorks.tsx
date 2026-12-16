import { WRAP } from './layout'
import { SectionHeading } from './SectionHeading'

const STEPS = [
  ['Se registra el trabajo diario', 'Docentes pasan lista, ponen notas y publican tareas en el aula, como ya lo hacen.'],
  ['La plataforma nota las señales', 'Faltas que se repiten, notas que bajan y tareas sin entregar se juntan y se explican.'],
  ['Una persona revisa y acompaña', 'Docentes y consejería ven los motivos, deciden qué hacer y dejan constancia del seguimiento.'],
] as const

export function HowItWorks() {
  return (
    <section id="como-funciona" aria-labelledby="como-funciona-titulo" className="bg-sheet py-16 md:py-24">
      <div className={WRAP}>
        <SectionHeading
          id="como-funciona-titulo"
          eyebrow="Cómo funciona"
          title="Del aula al acompañamiento, en tres pasos"
          lead="No hay que llenar nada más: las señales salen del trabajo que ya se hace."
        />
        <ol className="grid gap-8 md:grid-cols-3">
          {STEPS.map(([title, text], index) => (
            <li key={title} className="relative">
              <span
                aria-hidden="true"
                className="flex size-12 items-center justify-center rounded-full bg-logo-navy text-lg font-bold text-white"
              >
                {index + 1}
              </span>
              {index < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute top-6 left-16 hidden h-0.5 w-[calc(100%-4.5rem)] bg-linear-to-r from-logo-teal to-line md:block"
                />
              )}
              <h3 className="mt-5 text-xl font-bold text-logo-navy">{title}</h3>
              <p className="mt-2 text-ink-soft">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
