import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { usePageTitle } from '@/pages/usePageTitle'
import { PreviewNotice } from '@/components/molecules/PreviewNotice'

const STATES = [
  ['Pendiente', 'Se pidió el cambio, pero su correo actual sigue vigente hasta que confirme el nuevo.'],
  ['Confirmado', 'Demostró que controla la nueva dirección y el cambio quedó aplicado.'],
  ['Enlace no válido, vencido o ya usado', 'No se cambia nada. Debe pedir el cambio otra vez.'],
] as const

/** MPC-603. Waits for the mechanism and the contract of MPC-552. */
export default function ChangeEmailPage() {
  usePageTitle('Cambiar el correo')
  return (
    <>
      <PageHeader
        title="Cambiar el correo"
        lead="Cambie el correo de su propia cuenta y confirme que controla la nueva dirección."
      />
      <PreviewNotice />
      <Card className="max-w-2xl p-6">
        <fieldset disabled className="flex flex-col gap-5">
          <legend className="sr-only">Nuevo correo</legend>
          <TextField label="Nuevo correo electrónico" type="email" />
          <div>
            <Button type="submit">Solicitar el cambio</Button>
          </div>
        </fieldset>
      </Card>
      <Card className="max-w-2xl p-6">
        <h2 className="mb-3 text-xl font-bold">Estados de una solicitud</h2>
        <dl className="grid gap-3">
          {STATES.map(([name, meaning]) => (
            <div key={name}>
              <dt className="font-semibold">{name}</dt>
              <dd className="text-ink-soft">{meaning}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  )
}
