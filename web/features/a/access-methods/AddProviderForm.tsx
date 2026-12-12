import { useRef, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { SelectField } from '@/components/molecules/SelectField'
import { TextField } from '@/components/molecules/TextField'
import { addAccessProvider, type AccessProvider, type AccessProviderKind } from '../identity/api'
import { FailureNotice } from '../identity/FailureNotice'
import { KINDS, MAX_PROVIDERS, rejection } from './providers'

function failureTexts(result: Extract<ApiResult<AccessProvider>, { ok: false }>) {
  if (result.failure === 'conflict') return { title: 'No se añadió el proveedor', body: rejection(result.body) }
  if (result.failure === 'unavailable') {
    return {
      title: 'Servicio no disponible',
      body: 'No se confirmó el alta. Antes de reintentar, vuelva a cargar la página y revise la lista.',
    }
  }
  return {}
}

export function AddProviderForm({ count, onAdded }: { count: number; onAdded: (provider: AccessProvider) => void }) {
  const api = useApi()
  const [kind, setKind] = useState<AccessProviderKind>('OIDC')
  const [name, setName] = useState('')
  const [error, setError] = useState<string>()
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<ApiResult<AccessProvider> | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const full = count >= MAX_PROVIDERS

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (sending || full) return
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Escriba el nombre del proveedor.')
      return nameRef.current?.focus()
    }
    setError(undefined)
    setSending(true)
    setResult(null)
    const answer = await addAccessProvider(api, { kind, name: trimmed })
    setSending(false)
    setResult(answer)
    if (answer.ok) {
      onAdded(answer.data)
      setName('')
    }
  }

  return (
    <Card className="max-w-2xl p-6">
      <h2 className="mb-1 text-xl font-bold">Añadir proveedor</h2>
      <p className="mb-4 text-ink-soft">
        Se añade al final y desactivado. Por ahora solo se configura la conexión de Keycloak, en la opción «Conexión con Keycloak».
      </p>
      <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
        <SelectField label="Tipo" value={kind} onChange={(event) => setKind(event.target.value as AccessProviderKind)} disabled={sending || full}>
          {Object.entries(KINDS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <TextField
          ref={nameRef}
          label="Nombre del proveedor"
          hint="Hasta 80 caracteres, sin repetir el de otro proveedor. Por ejemplo, «Google institucional»."
          error={error}
          value={name}
          onChange={(event) => setName(event.target.value)}
          readOnly={sending}
          disabled={full}
          maxLength={80}
          autoComplete="off"
          required
        />
        {full && <p className="font-semibold text-warning">La institución alcanzó el máximo de {MAX_PROVIDERS} proveedores.</p>}
        {result && !result.ok && <FailureNotice failure={result.failure} {...failureTexts(result)} />}
        {result?.ok && (
          <Alert tone="success" focus title={`Proveedor “${result.data.name}” añadido`}>
            <p>Está desactivado: no se ofrece al ingresar.</p>
          </Alert>
        )}
        <div>
          <Button type="submit" variant="secondary" busy={sending} disabled={full}>
            {sending ? 'Añadiendo…' : 'Añadir proveedor'}
          </Button>
        </div>
      </form>
    </Card>
  )
}
