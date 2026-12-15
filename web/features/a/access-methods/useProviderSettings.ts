import { useState } from 'react'
import { useApi } from '@/api/apiContext'
import { useToast } from '@/components/molecules/Toast'
import { configureAccessProviders, type AccessProvider } from '../identity/api'
import { changeFailure, type ProviderFailure } from './providers'

/**
 * What a person can change of an access method that exists: whether it is on and where the sign-in
 * offers it. Nothing is sent until "Guardar". The server wants every provider exactly once, so the
 * others are sent as they are, with this one in its new place.
 */
export function useProviderSettings(initial: AccessProvider[], providerId: string) {
  const api = useApi()
  const toast = useToast()
  /** The providers as the server has them. */
  const [saved, setSaved] = useState(initial)
  const index = saved.findIndex((item) => item.id === providerId)
  const provider = saved[index]!
  const [enabled, setEnabled] = useState(provider.enabled)
  const [position, setPosition] = useState(index)
  const [sending, setSending] = useState(false)
  /** How many times it was saved, so that the history is read again. */
  const [saves, setSaves] = useState(0)
  const [failed, setFailed] = useState<ProviderFailure | null>(null)

  const changed = enabled !== provider.enabled || position !== index

  const turn = (on: boolean) => {
    setFailed(null)
    setEnabled(on)
  }
  const place = (at: number) => {
    setFailed(null)
    setPosition(at)
  }
  const discard = () => {
    setFailed(null)
    setEnabled(provider.enabled)
    setPosition(index)
  }

  const save = async () => {
    if (sending || !changed) return
    setSending(true)
    setFailed(null)
    const next = saved.filter((item) => item.id !== provider.id)
    next.splice(position, 0, { ...provider, enabled })
    const answer = await configureAccessProviders(api, {
      keepLocalAccounts: next.some((item) => item.kind === 'LOCAL' && item.enabled),
      providers: next.map(({ id, enabled: on }) => ({ id, enabled: on })),
    })
    setSending(false)
    if (!answer.ok) {
      // A rejected change goes back to what the server had.
      if (answer.failure === 'conflict') discard()
      setFailed(changeFailure(answer))
      return
    }
    const providers = answer.data.providers
    const at = providers.findIndex((item) => item.id === provider.id)
    setSaved(providers)
    setEnabled(providers[at]?.enabled ?? enabled)
    setPosition(at < 0 ? position : at)
    setSaves((count) => count + 1)
    toast({ message: 'Configuración guardada' })
  }

  return { provider, count: saved.length, enabled, position, changed, sending, failed, saves, turn, place, discard, save }
}

export type ProviderSettings = ReturnType<typeof useProviderSettings>
