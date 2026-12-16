export type Simulation = 'real' | 'with-links' | 'without-links'

const OPTIONS: readonly [Simulation, string][] = [
  ['real', 'Según la configuración'],
  ['with-links', 'Con enlaces'],
  ['without-links', 'Sin enlaces'],
]

/** Reads `?downloads=` so that a simulation can be opened from an address. */
export function simulationFrom(search: string): Simulation {
  const value = new URLSearchParams(search).get('downloads')
  return value === 'with' ? 'with-links' : value === 'without' ? 'without-links' : 'real'
}

/**
 * Only while developing: shows how the downloads look with every link published and with none, without
 * touching the settings. Vite removes it from a build.
 */
export function DownloadsSimulation({ value, onChange }: { value: Simulation; onChange: (next: Simulation) => void }) {
  return (
    <div role="group" aria-label="Simulación de las descargas" className="border-b border-warning bg-warning-soft py-2 text-sm">
      <div className="mx-auto flex w-[min(1120px,100%-2.5rem)] flex-wrap items-center gap-x-4 gap-y-2">
        <strong className="text-warning">Solo en desarrollo</strong>
        <span>Ver las descargas:</span>
        {OPTIONS.map(([option, label]) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
            className={`min-h-9 rounded-control border px-3 font-semibold ${value === option ? 'border-warning bg-warning text-white' : 'border-warning text-warning hover:bg-white'}`}
          >
            {label}
          </button>
        ))}
        {value === 'with-links' && <span>Las direcciones son inventadas.</span>}
      </div>
    </div>
  )
}
