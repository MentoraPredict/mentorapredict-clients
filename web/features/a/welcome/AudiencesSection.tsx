import { HeartHandshake, Presentation, Settings, Users, type LucideIcon } from 'lucide-react'
import { WRAP } from './layout'
import { SectionHeading } from './SectionHeading'

const AUDIENCES: readonly [string, string, LucideIcon][] = [
  ['Docentes', 'Pasan lista, ponen notas, publican tareas y ven las alertas de sus aulas.', Presentation],
  ['Consejería', 'Reciben los casos y las derivaciones, y llevan un seguimiento confidencial.', HeartHandshake],
  ['Administración', 'Configuran los datos de la institución, los módulos, los roles y la forma de ingresar.', Settings],
  ['Familias', 'Reciben avisos y citaciones con constancia, sin grupos de mensajería.', Users],
]

export function AudiencesSection() {
  return (
    <section id="personas" aria-labelledby="personas-titulo" className="border-y border-line bg-canvas py-16 md:py-24">
      <div className={WRAP}>
        <SectionHeading
          id="personas-titulo"
          eyebrow="Para quién"
          title="Para cada persona de la institución"
          lead="Cada rol ve solo lo que necesita, con su propio color y sus propias aplicaciones."
        />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map(([title, text, Icon]) => (
            <li key={title} className="rounded-dialog border border-line bg-sheet p-6">
              <Icon className="size-11 rounded-card bg-logo-teal/15 p-2.5 text-logo-navy" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-bold text-logo-navy">{title}</h3>
              <p className="mt-2 text-sm text-ink-soft">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
