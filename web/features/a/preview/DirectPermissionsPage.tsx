import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { usePageTitle } from '@/pages/usePageTitle'
import { PreviewNotice } from './PreviewNotice'

const EXAMPLES = ['Permiso de ejemplo A', 'Permiso de ejemplo B', 'Permiso de ejemplo C']

/** MPC-599 (HU-IDN-012). Waits for the contract of MPC-147. */
export default function DirectPermissionsPage() {
  usePageTitle('Permisos directos')
  return (
    <>
      <PageHeader
        title="Permisos directos y denegaciones"
        lead="Ajuste los permisos de una persona sin cambiar su rol."
      />
      <PreviewNotice />
      <Alert tone="warning" title="La denegación prevalece">
        <p>Un permiso denegado a una persona queda bloqueado aunque uno de sus roles lo incluya. Lo evalúa el servidor.</p>
      </Alert>
      <Card className="p-6">
        <fieldset disabled className="flex flex-col gap-5">
          <legend className="sr-only">Permisos de un usuario</legend>
          <TextField label="Usuario" hint="Falta definir cómo se busca y se elige al usuario." />
          {EXAMPLES.map((name) => (
            <fieldset key={name} className="flex flex-wrap gap-x-6 gap-y-1 border-t border-line pt-3">
              <legend className="float-left mr-auto min-w-48 font-semibold">{name}</legend>
              {['Según el rol', 'Conceder', 'Denegar'].map((option, index) => (
                <label key={option} className="flex min-h-11 items-center gap-2">
                  <input type="radio" name={name} className="size-4 accent-brand" defaultChecked={index === 0} />
                  {option}
                </label>
              ))}
            </fieldset>
          ))}
          <div>
            <Button type="submit">Guardar cambios</Button>
          </div>
        </fieldset>
      </Card>
    </>
  )
}
