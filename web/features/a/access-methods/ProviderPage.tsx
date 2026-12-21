import { Power, PowerOff } from 'lucide-react'
import { useCallback } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { PageActions } from '@/app/PageActions'
import { useDetailCrumb } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Select } from '@/components/atoms/Select'
import { ActionsMenu } from '@/components/molecules/ActionsMenu'
import { Alert } from '@/components/molecules/Alert'
import { Field } from '@/components/molecules/Field'
import { SaveButtons } from '@/components/molecules/SaveButtons'
import { RecordSheet, RecordValue } from '@/components/templates/RecordSheet'
import { usePageTitle } from '@/pages/usePageTitle'
import { getAccessProviders, type AccessProvider } from '../identity/api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { ProviderExtension } from './ProviderExtension'
import { KINDS, PROVIDERS_PATH, stateText } from './providers'
import { useProviderSettings } from './useProviderSettings'

const LEAD =
  'Active o desactive este método desde «Acciones» y elija en qué lugar se ofrece al ingresar (1 es el primero). Si lo desactiva, nadie podrá ingresar por él, pero no se elimina ninguna cuenta. Si su tipo tiene ajustes propios, aparecen en una pestaña, y debajo queda el historial de cambios.'

/** The page of one access method. Every type shares it; a type with settings of its own adds them below. */
export function ProviderPage() {
  const { providerId = '' } = useParams()
  const created = (useLocation().state as { created?: boolean } | null)?.created === true
  const api = useApi()
  const load = useCallback(() => getAccessProviders(api), [api])
  const { result, reload } = useQuery(load)
  const provider = result?.ok ? result.data.providers.find((item) => item.id === providerId) : undefined
  usePageTitle(provider?.name ?? 'Método de acceso')
  useDetailCrumb(provider?.name)

  if (!result) return <LoadingBlock label="Cargando el método de acceso…" />
  if (!result.ok) return <FailureNotice failure={result.failure} onRetry={reload} />
  if (!provider) {
    return (
      <>
        <FailureNotice failure="not-found" title="Método de acceso no encontrado" body="Su institución no tiene un método de acceso con ese identificador." />
        <Link to={PROVIDERS_PATH} className="text-brand underline">
          Volver a los métodos de acceso
        </Link>
      </>
    )
  }
  return <ProviderEditor providers={result.data.providers} providerId={provider.id} created={created} onReload={reload} />
}

interface ProviderEditorProps {
  providers: AccessProvider[]
  providerId: string
  created: boolean
  onReload: () => void
}

function ProviderEditor({ providers, providerId, created, onReload }: ProviderEditorProps) {
  const settings = useProviderSettings(providers, providerId)
  const { provider, enabled, position, count, changed, sending, failed, saves } = settings
  const unavailable = !provider.available
  const shown = { enabled, available: provider.available }

  return (
    <>
      <PageActions>
        <SaveButtons dirty={changed} sending={sending} onSave={() => void settings.save()} onDiscard={settings.discard} />
        <ActionsMenu
          items={[
            enabled
              ? { id: 'turn', label: 'Desactivar', icon: PowerOff, ...(sending ? { unavailable: 'Se está guardando.' } : { onSelect: () => settings.turn(false) }) }
              : {
                  id: 'turn',
                  label: 'Activar',
                  icon: Power,
                  ...(unavailable
                    ? { unavailable: 'Todavía no está disponible: no se puede activar.' }
                    : sending
                      ? { unavailable: 'Se está guardando.' }
                      : { onSelect: () => settings.turn(true) }),
                },
          ]}
        />
      </PageActions>

      {created && (
        <Alert tone="success" focus title={`Método “${provider.name}” creado`}>
          <p>Se creó desactivado y al final de la lista. Actívelo cuando esté listo.</p>
        </Alert>
      )}
      {failed && (
        <FailureNotice failure={failed.failure} {...(failed.title ? { title: failed.title } : {})} {...(failed.body ? { body: failed.body } : {})} onRetry={() => void settings.save()} />
      )}
      {failed?.reload && (
        <div>
          <Button variant="secondary" onClick={onReload}>
            Volver a cargar
          </Button>
        </div>
      )}

      <ProviderExtension provider={provider} version={saves}>
        {(tabs) => (
          <RecordSheet
            title={provider.name}
            lead={LEAD}
            tabs={tabs}
            fields={
              <>
                <Field label="Nombre">
                  <RecordValue>{provider.name}</RecordValue>
                </Field>
                <Field label="Tipo">
                  <RecordValue>
                    <Badge>{KINDS[provider.kind] ?? provider.kind}</Badge>
                  </RecordValue>
                </Field>
              </>
            }
            secondary={
              <>
                <Field label="Estado">
                  <RecordValue>
                    <Badge tone={enabled ? 'brand' : 'neutral'}>{stateText(shown)}</Badge>
                  </RecordValue>
                </Field>
                <Field label="Posición" htmlFor="provider-position">
                  <RecordValue>
                    <Select
                      id="provider-position"
                      value={position}
                      disabled={sending}
                      className="w-24"
                      onChange={(event) => settings.place(Number(event.target.value))}
                    >
                      {Array.from({ length: count }, (_, at) => (
                        <option key={at} value={at}>
                          {at + 1}
                        </option>
                      ))}
                    </Select>
                  </RecordValue>
                </Field>
              </>
            }
          />
        )}
      </ProviderExtension>
    </>
  )
}
