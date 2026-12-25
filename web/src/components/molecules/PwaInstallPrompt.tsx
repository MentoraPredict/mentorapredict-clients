import { Download } from 'lucide-react'
import { Button } from '@/components/atoms/Button'
import { dismissInstallPrompt, promptInstall, usePwaInstall } from '@/pwa/install'

/** Invitation to install the web as an application. It only appears when the browser allows it. */
export function PwaInstallPrompt({ className = '' }: { className?: string }) {
  const install = usePwaInstall()
  if (!install.available) return null

  return (
    <aside
      aria-label="Instalar la aplicación"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-card border border-brand bg-brand-soft p-4 ${className}`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <Download className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-semibold text-ink">Instale MentoraPredict en este equipo</p>
          <p className="text-sm text-ink-soft">
            Ábrala en su propia ventana y conserve la interfaz disponible sin conexión. Los datos
            necesitan conexión con el servicio.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void promptInstall()}>Instalar aplicación</Button>
        <Button variant="secondary" onClick={dismissInstallPrompt}>
          Ahora no
        </Button>
      </div>
    </aside>
  )
}
