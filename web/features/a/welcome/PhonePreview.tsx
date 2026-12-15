import { roleColors } from '@mentorapredict/core/role-colors'
import { Bell, BookOpen, ChartColumn, ClipboardCheck } from 'lucide-react'

const TILES = [
  { name: 'Mis aulas', icon: BookOpen },
  { name: 'Asistencia', icon: ClipboardCheck },
  { name: 'Calificaciones', icon: ChartColumn },
]

/** A drawing of the home page of the mobile application, with the colour of the teacher role. Not a capture. */
export function PhonePreview({ className = '' }: { className?: string }) {
  const { main } = roleColors('DOC')
  return (
    <div
      aria-hidden="true"
      className={`w-[min(230px,60vw)] overflow-hidden rounded-[30px] border-8 border-logo-navy bg-canvas text-left text-xs shadow-2xl ${className}`}
    >
      <div className="relative border-y-4 bg-sheet px-3 py-2.5" style={{ borderColor: main }}>
        <strong className="block text-logo-navy">MentoraPredict</strong>
        <span className="block text-ink-soft">Unidad Educativa de Ejemplo</span>
        <em className="block font-bold not-italic" style={{ color: main }}>
          Docente
        </em>
        <Bell className="absolute right-3 bottom-2.5 size-4 text-logo-navy" />
      </div>
      <div className="grid gap-2 p-3">
        <b>Aplicaciones</b>
        {TILES.map(({ name, icon: Icon }) => (
          <div key={name} className="flex items-center gap-2 rounded-card border border-line bg-sheet p-2 font-bold">
            <Icon className="size-7 rounded-control bg-brand-soft p-1.5 text-brand" />
            <span>{name}</span>
          </div>
        ))}
      </div>
      <div className="flex justify-around border-t border-line bg-sheet p-2.5 text-ink-soft">
        <span className="font-bold text-brand">Inicio</span>
        <span>Buscar</span>
        <span>Más</span>
      </div>
    </div>
  )
}
