import { Bell, BookOpen, ChartColumn, ClipboardCheck, LayoutGrid } from 'lucide-react'

const SIDEBAR = [LayoutGrid, BookOpen, ClipboardCheck, ChartColumn, Bell]

const KPIS = [
  ['En seguimiento', '4', 'text-warning'],
  ['Revisadas hoy', '2', 'text-brand'],
  ['Sin novedad', '21', 'text-success'],
] as const

const ROWS = [
  ['Estudiante 1', 'Riesgo académico', 'Medio', 'border-warning bg-warning-soft text-warning'],
  ['Estudiante 2', 'Asistencia', 'Alto', 'border-danger bg-danger-soft text-danger'],
  ['Estudiante 3', 'Conducta', 'Bajo', 'border-success bg-sheet text-success'],
] as const

/** A drawing of the early-warning screen inside a browser window, with invented data. Not a capture. */
export function ProductMockup() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-dialog border border-line bg-sheet shadow-2xl">
      <div className="flex items-center gap-2 border-b border-line bg-canvas px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-danger/70" />
        <span className="size-2.5 rounded-full bg-warning/70" />
        <span className="size-2.5 rounded-full bg-success/70" />
        <span className="ml-3 flex-1 rounded-full bg-sheet px-3 py-1 text-xs text-ink-soft">mentorapredict · Alerta temprana</span>
      </div>
      <div className="flex min-h-72">
        <div className="flex w-12 shrink-0 flex-col items-center gap-3 border-r border-line bg-canvas py-4">
          {SIDEBAR.map((Icon, index) => (
            <Icon key={index} className={`size-5 ${index === 0 ? 'text-brand' : 'text-control'}`} />
          ))}
        </div>
        <div className="flex-1 p-4 text-sm">
          <p className="font-bold text-logo-navy">Alerta temprana · 2.º B</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {KPIS.map(([label, value, tone]) => (
              <div key={label} className="rounded-card border border-line p-2.5">
                <p className="text-[11px] text-ink-soft">{label}</p>
                <p className={`text-2xl font-bold ${tone}`}>{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 divide-y divide-line rounded-card border border-line">
            {ROWS.map(([name, kind, level, tone]) => (
              <div key={name} className="flex items-center justify-between gap-2 px-3 py-2">
                <div>
                  <p className="font-semibold">{name}</p>
                  <p className="text-[11px] text-ink-soft">{kind}</p>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${tone}`}>{level}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
