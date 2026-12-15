import { ChevronDown } from 'lucide-react'
import { WRAP } from './layout'
import { SectionHeading } from './SectionHeading'

const QUESTIONS = [
  [
    '¿Es un producto comercial?',
    'No. Es un proyecto académico de la Universidad Central del Ecuador (Programación Distribuida) y todavía está en desarrollo.',
  ],
  [
    '¿La alerta decide por mí?',
    'No. La alerta muestra por qué apareció y la revisa una persona antes de actuar: la predicción apoya, no decide.',
  ],
  [
    '¿Qué datos usa?',
    'Los del trabajo diario: asistencia, notas y tareas. El acceso depende del rol y se registra cada acceso a datos personales.',
  ],
  [
    '¿Funciona sin conexión?',
    'Las operaciones esenciales deberán poder completarse sin conexión. Hoy esa parte todavía no está disponible.',
  ],
  [
    '¿Dónde inicio sesión?',
    'Con el botón «Iniciar sesión» de esta página, usando la cuenta que su institución le dio.',
  ],
] as const

export function FaqSection() {
  return (
    <section id="preguntas" aria-labelledby="preguntas-titulo" className="bg-canvas py-16 md:py-24">
      <div className={`${WRAP} max-w-3xl`}>
        <SectionHeading id="preguntas-titulo" eyebrow="Preguntas" title="Preguntas frecuentes" center />
        <div className="divide-y divide-line rounded-dialog border border-line bg-sheet">
          {QUESTIONS.map(([question, answer]) => (
            <details key={question} className="group px-5 py-4">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-bold text-logo-navy [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="pt-2 pb-1 text-ink-soft">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
