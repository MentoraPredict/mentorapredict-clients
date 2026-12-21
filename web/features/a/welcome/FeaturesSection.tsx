import {
  BellRing,
  BookOpenCheck,
  ClipboardCheck,
  GraduationCap,
  HeartHandshake,
  Mail,
  Puzzle,
  type LucideIcon,
} from 'lucide-react'
import { WRAP } from './layout'
import { SectionHeading } from './SectionHeading'

interface Feature {
  title: string
  text: string
  icon: LucideIcon
  /** How many of the three columns it takes on a wide screen. */
  span?: 'wide'
}

// From the capabilities of the README of the repository. They are the plan of the product.
const FEATURES: readonly Feature[] = [
  {
    title: 'Alerta temprana',
    text: 'Riesgo académico y de conducta por separado, con los motivos a la vista y la revisión de una persona antes de actuar.',
    icon: BellRing,
    span: 'wide',
  },
  {
    title: 'Aula virtual',
    text: 'Materiales, tareas, cuestionarios y anuncios por asignatura y paralelo. Es el centro de todo lo demás.',
    icon: BookOpenCheck,
  },
  {
    title: 'Calificaciones y libretas',
    text: 'Notas, cierre de periodos y documentos oficiales, con las reglas del Ministerio de Educación como configuración.',
    icon: GraduationCap,
  },
  {
    title: 'Asistencia',
    text: 'Registro por clase, justificaciones y aviso antes de llegar al límite de faltas.',
    icon: ClipboardCheck,
  },
  {
    title: 'Familias',
    text: 'Avisos y citaciones con constancia, sin grupos de mensajería con datos de menores.',
    icon: Mail,
  },
  {
    title: 'Acompañamiento',
    text: 'Casos de consejería y derivaciones, con seguimiento confidencial.',
    icon: HeartHandshake,
    span: 'wide',
  },
  {
    title: 'A la medida',
    text: 'Cada institución activa solo los módulos que necesita.',
    icon: Puzzle,
  },
]

/** The bars of the first card: how the risk of a group changes, as a drawing. */
const BARS = [38, 46, 41, 58, 52, 71, 64, 82]

export function FeaturesSection() {
  return (
    <section id="plataforma" aria-labelledby="plataforma-titulo" className="bg-canvas py-16 md:py-24">
      <div className={WRAP}>
        <SectionHeading
          id="plataforma-titulo"
          eyebrow="Plataforma"
          title="Qué reunirá la plataforma"
          lead="Todo el trabajo de una institución en un solo lugar. La plataforma está en construcción: esto es lo que se está haciendo."
        />
        <ul className="grid gap-5 md:grid-cols-3">
          {FEATURES.map(({ title, text, icon: Icon, span }, index) => (
            <li
              key={title}
              className={`flex flex-col rounded-dialog border border-line bg-sheet p-6 transition-shadow hover:shadow-lg ${span === 'wide' ? 'md:col-span-2' : ''}`}
            >
              <Icon className="size-11 rounded-card bg-brand-soft p-2.5 text-brand" aria-hidden="true" />
              <h3 className="mt-4 text-xl font-bold text-logo-navy">{title}</h3>
              <p className="mt-2 text-ink-soft">{text}</p>
              {index === 0 && (
                <div aria-hidden="true" className="mt-6 flex h-24 items-end gap-2">
                  {BARS.map((height, bar) => (
                    <span
                      key={bar}
                      style={{ height: `${height}%` }}
                      className={`flex-1 rounded-t-control ${height > 70 ? 'bg-warning' : 'bg-logo-teal/50'}`}
                    />
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
