import { useRef, useState } from 'react'
import { PageHeader } from '@/components/molecules/PageHeader'
import { RecordHistory } from '@/components/organisms/RecordHistory'
import { usePageTitle } from '@/pages/usePageTitle'
import { KEYCLOAK_HISTORY_PATH } from '../identity/api'
import { KeycloakSettings, type KeycloakSettingsHandle } from './KeycloakSettings'

export function KeycloakConnectionPage() {
  usePageTitle('Conexión con Keycloak')
  // Grows with every change of the connection, so the history is read again.
  const [changes, setChanges] = useState(0)
  const keycloak = useRef<KeycloakSettingsHandle>(null)

  return (
    <>
      <PageHeader
        title="Conexión con Keycloak"
        lead="El servidor, el realm y el cliente con los que se ingresa con cuentas de Keycloak."
      />
      <RecordHistory
        path={KEYCLOAK_HISTORY_PATH}
        version={changes}
        recovery={{
          fields: ['baseUrl', 'publicUrl', 'realm', 'clientId'],
          apply: (values) => keycloak.current?.recover(values),
        }}
      >
        <KeycloakSettings ref={keycloak} onChanged={() => setChanges((count) => count + 1)} />
      </RecordHistory>
    </>
  )
}
