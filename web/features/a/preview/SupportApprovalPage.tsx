import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { PageHeader } from '@/components/molecules/PageHeader'
import { usePageTitle } from '@/pages/usePageTitle'
import { PreviewNotice } from '@/components/molecules/PreviewNotice'

/**
 * MPC-602 (HU-IDN-007). Waits for the contract of MPC-100. Only the side of the institution: support
 * uses platform accounts, which do not open this application.
 */
export default function SupportApprovalPage() {
  usePageTitle('Acceso de soporte')
  return (
    <>
      <PageHeader
        title="Acceso excepcional de soporte"
        lead="Revise y apruebe las solicitudes de soporte para entrar en su institución."
      />
      <PreviewNotice />
      <Card className="flex flex-col items-start gap-4 p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-bold">Solicitud de ejemplo</h2>
          <Badge>Pendiente</Badge>
        </div>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-semibold text-ink-soft">Motivo</dt>
            <dd>El motivo que escriba soporte.</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-ink-soft">Caducidad</dt>
            <dd>La fecha y hora en que termina el acceso aprobado.</dd>
          </div>
        </dl>
        <Button disabled>Aprobar acceso</Button>
      </Card>
    </>
  )
}
