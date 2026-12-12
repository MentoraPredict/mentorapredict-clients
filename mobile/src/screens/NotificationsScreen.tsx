import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { Shell } from './Shell'

/** The notification centre of DOC-UXD-02 (section 12). It has no server contract yet. */
export function NotificationsScreen() {
  return (
    <Shell screenKey="notifications" tab="notifications" trail={[{ label: 'Notificaciones' }]}>
      <PageHeader title="Notificaciones" lead="Las novedades que requieren su atención." />
      <Alert tone="info" title="Próximamente" body="Todavía no puede recibir notificaciones." />
    </Shell>
  )
}
