import { useState } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import type { components } from '@/api/contract/identity'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { configureAccessProviders, type AccessProvider } from '../identity/api'
import { FailureNotice } from '../identity/FailureNotice'
import { AddProviderForm } from './AddProviderForm'
import { ProviderList } from './ProviderList'
import { rejection } from './providers'

type Result = ApiResult<components['schemas']['AccessProvidersResponse']>

const same = (a: AccessProvider[], b: AccessProvider[]) =>
  a.length === b.length && a.every((item, index) => item.id === b[index]?.id && item.enabled === b[index]?.enabled)

function failureTexts(result: Extract<Result, { ok: false }>) {
  if (result.failure === 'conflict') {
    return { title: 'No se aplicó el cambio', body: `${rejection(result.body)} Se mantiene la configuración anterior.` }
  }
  // The server wants every provider exactly once: someone else may have changed the list.
  if (result.failure === 'invalid') {
    return { title: 'La lista cambió en el servidor', body: 'No se guardó nada. Vuelva a cargar la lista.' }
  }
  return {}
}

export function AccessProviders({ initial, onReload }: { initial: AccessProvider[]; onReload: () => void }) {
  const api = useApi()
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(initial)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const dirty = !same(draft, saved)

  const edit = (next: AccessProvider[]) => {
    setDraft(next)
    setResult(null)
  }

  const save = async () => {
    setSending(true)
    setResult(null)
    const answer = await configureAccessProviders(api, {
      keepLocalAccounts: draft.some((provider) => provider.kind === 'LOCAL' && provider.enabled),
      providers: draft.map(({ id, enabled }) => ({ id, enabled })),
    })
    setSending(false)
    setResult(answer)
    if (answer.ok) {
      setSaved(answer.data.providers)
      setDraft(answer.data.providers)
    } else if (answer.failure === 'conflict') {
      setDraft(saved)
    }
  }

  return (
    <>
      {result?.ok && <Alert tone="success" focus title="Configuración guardada" />}
      {result && !result.ok && (
        <FailureNotice failure={result.failure} {...failureTexts(result)} onRetry={() => void save()} />
      )}
      {result && !result.ok && result.failure === 'invalid' && (
        <div>
          <Button variant="secondary" onClick={onReload}>
            Volver a cargar
          </Button>
        </div>
      )}

      <ProviderList providers={draft} disabled={sending} onChange={edit} />

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => void save()} busy={sending} disabled={!dirty}>
          {sending ? 'Guardando…' : 'Guardar cambios'}
        </Button>
        <Button variant="secondary" onClick={() => edit(saved)} disabled={!dirty || sending}>
          Descartar cambios
        </Button>
      </div>

      <AddProviderForm
        count={saved.length}
        // The new provider goes to the end of both lists, so the unsaved changes are kept.
        onAdded={(provider) => {
          setSaved((list) => [...list, provider])
          setDraft((list) => [...list, provider])
          setResult(null)
        }}
      />
    </>
  )
}
