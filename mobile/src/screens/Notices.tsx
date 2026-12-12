import { useRouter, type Href } from 'expo-router'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'

export function ComingSoon({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <Alert tone="info" title="Próximamente" body="Esta pantalla todavía no está disponible." />
    </>
  )
}

export function Unavailable({ kind }: { kind: 'forbidden' | 'unknown' }) {
  const router = useRouter()
  const forbidden = kind === 'forbidden'
  return (
    <>
      <PageHeader title={forbidden ? 'Sin acceso' : 'Página no encontrada'} />
      <Alert
        tone="warning"
        title={forbidden ? 'No disponible aquí' : 'La dirección no existe'}
        body={
          forbidden
            ? 'Su rol no incluye esta sección en el teléfono. Para administrar la institución use la web.'
            : 'Vuelva a sus aplicaciones.'
        }
      />
      <Button label="Ir a las aplicaciones" onPress={() => router.dismissTo('/' as Href)} />
    </>
  )
}
