import { Lock, MessageSquareText, WifiOff, type LucideIcon } from 'lucide-react'
import { WRAP } from './layout'
import { SectionHeading } from './SectionHeading'

const PRINCIPLES: readonly [string, string, LucideIcon][] = [
  ['Siempre con explicación', 'Cada alerta dice por qué apareció y la revisa una persona antes de actuar.', MessageSquareText],
  ['Datos de menores protegidos', 'El acceso depende del rol y se registra cada acceso a datos personales.', Lock],
  ['Pensada para poca conectividad', 'Las operaciones esenciales deberán poder completarse sin conexión.', WifiOff],
]

const REASONS = ['3 inasistencias en las últimas 2 semanas', 'El promedio bajó de 8,4 a 7,1 en un periodo', '2 tareas sin entregar']

/** The alert of an example: what it says and who has the last word. Invented data. */
function ExampleAlert() {
  return (
    <figure className="rounded-dialog bg-sheet p-6 text-ink shadow-2xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-ink-soft">Alerta de ejemplo</p>
          <p className="text-lg font-bold text-logo-navy">Estudiante 1 · Riesgo académico</p>
        </div>
        <span className="rounded-full border border-warning bg-warning-soft px-3 py-0.5 text-xs font-bold text-warning">Medio</span>
      </div>
      <p className="mt-4 text-sm font-bold">Por qué apareció</p>
      <ul className="mt-2 grid gap-1.5 text-sm text-ink-soft">
        {REASONS.map((reason) => (
          <li key={reason} className="flex gap-2">
            <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-logo-teal" />
            {reason}
          </li>
        ))}
      </ul>
      <p className="mt-5 rounded-card bg-canvas px-3 py-2 text-sm font-semibold">Pendiente de revisión por una persona</p>
      <figcaption className="mt-3 text-xs text-ink-soft">Ejemplo con datos inventados.</figcaption>
    </figure>
  )
}

export function PrinciplesSection() {
  return (
    <section id="principios" aria-labelledby="principios-titulo" className="bg-logo-navy py-16 md:py-24">
      <div className={`${WRAP} grid items-center gap-12 md:grid-cols-2`}>
        <div>
          <SectionHeading
            id="principios-titulo"
            eyebrow="Principios"
            title="La predicción apoya, no decide"
            lead="Una alerta es un aviso para mirar con atención, no un veredicto sobre una persona."
            light
          />
          <ul className="grid gap-6">
            {PRINCIPLES.map(([title, text, Icon]) => (
              <li key={title} className="flex gap-4">
                <Icon className="size-11 shrink-0 rounded-card bg-white/10 p-2.5 text-logo-teal" aria-hidden="true" />
                <div>
                  <h3 className="text-lg font-bold text-white">{title}</h3>
                  <p className="mt-1 text-white/75">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <ExampleAlert />
      </div>
    </section>
  )
}
