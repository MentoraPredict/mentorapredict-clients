import Constants from 'expo-constants'
import { Alert } from '@/components/molecules/Alert'
import { DataList } from '@/components/molecules/DataList'
import { PageHeader } from '@/components/molecules/PageHeader'
import { INSTITUTION_NAME } from '@/config'
import { useSessionContext } from '@/workspace/SessionContext'
import { Shell } from './Shell'

export function AboutScreen() {
  const { services } = useSessionContext()

  return (
    <Shell screenKey="about" tab="more">
      <PageHeader title="Acerca de la app" />
      <DataList
        rows={[
          ['Aplicación', 'MentoraPredict'],
          ['Versión instalada', Constants.expoConfig?.version ?? 'No disponible'],
          ['Institución', INSTITUTION_NAME],
        ]}
      />
      <Alert
        tone="info"
        title="Sus datos"
        body={
          services.demo
            ? 'Esta es una versión de prueba: usa datos inventados y no envía información a ningún servidor.'
            : 'El aviso de privacidad de su institución todavía no está disponible en la aplicación.'
        }
      />
    </Shell>
  )
}
