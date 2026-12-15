import { listIntegrityCheckpoints, verifyIntegrity, type IntegrityCheckpoint, type IntegrityVerification } from '@mentorapredict/core/audit/api'
import { shortId, verificationText } from '@mentorapredict/core/audit/texts'
import { useCallback, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { usePaged } from '@/api/usePaged'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import { usePageTitle } from '@/pages/usePageTitle'
import { formatMoment } from './format'

const COLUMNS: readonly Column<IntegrityCheckpoint>[] = [
  { id: 'number', label: 'N.º', sort: (checkpoint) => checkpoint.number, cell: (checkpoint) => <span className="font-semibold tabular-nums">{checkpoint.number}</span> },
  { id: 'covers', label: 'Cubre', cell: (checkpoint) => `Registros del ${checkpoint.fromRecordNumber} al ${checkpoint.toRecordNumber}` },
  { id: 'signed', label: 'Firmado', sort: (checkpoint) => checkpoint.signedAt, cell: (checkpoint) => formatMoment(checkpoint.signedAt) },
  { id: 'key', label: 'Llave', cell: (checkpoint) => <code className="text-sm">{checkpoint.keyId}</code> },
  { id: 'signature', label: 'Firma', cell: (checkpoint) => <code className="text-sm">{shortId(checkpoint.signature)}…</code> },
]

/** The result of asking the service to recalculate the chain. It changes nothing in the log. */
function Verification() {
  const api = useApi()
  const [from, setFrom] = useState('')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<ApiResult<IntegrityVerification> | null>(null)
  const wrong = from !== '' && !(Number.isInteger(Number(from)) && Number(from) >= 1)

  async function verify(event: FormEvent) {
    event.preventDefault()
    if (sending || wrong) return
    setSending(true)
    setResult(null)
    const answer = await verifyIntegrity(api, from === '' ? undefined : Number(from))
    setSending(false)
    setResult(answer)
  }

  return (
    <section aria-labelledby="integrity-verify" className="flex flex-col gap-3">
      <h2 id="integrity-verify" className="text-xl font-bold">
        Verificar la cadena
      </h2>
      <Card className="max-w-2xl p-6">
        <form noValidate onSubmit={(event) => void verify(event)} className="flex flex-col gap-5">
          <TextField
            label="Desde el registro"
            type="number"
            min={1}
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            hint="Sin número se revisa todo, desde el primer registro. Verificar no cambia nada en la bitácora."
            error={wrong ? 'Escriba un número entero desde 1.' : undefined}
          />
          <div>
            <Button type="submit" busy={sending} disabled={wrong}>
              {sending ? 'Verificando…' : 'Verificar la cadena'}
            </Button>
          </div>
        </form>
      </Card>
      {result?.ok && (
        <Alert tone={result.data.intact ? 'success' : 'danger'} focus title={result.data.intact ? 'La cadena está intacta' : 'La cadena no coincide'}>
          <p>{verificationText(result.data)}</p>
        </Alert>
      )}
      {result && !result.ok && <FailureNotice failure={result.failure} />}
    </section>
  )
}

/** "Integridad": the signed checkpoints of the log and the way to check that nobody altered it. */
export default function IntegrityPage() {
  usePageTitle('Integridad de la bitácora')
  const api = useApi()
  const first = useCallback(() => listIntegrityCheckpoints(api, { limit: 20 }), [api])
  const next = useCallback((cursor: string) => listIntegrityCheckpoints(api, { limit: 20, cursor }), [api])
  const list = usePaged(first, next)
  const { result } = list

  return (
    <>
      <PageHeader
        title="Integridad de la bitácora"
        lead="Cada registro lleva la huella del anterior, y cada cierto número de registros el servicio firma un punto de control. Verificar recalcula todo para comprobar que nadie alteró nada."
      />
      <div className="flex max-w-5xl flex-col gap-8">
        <Verification />
        <section aria-labelledby="integrity-checkpoints" className="flex flex-col gap-3">
          <h2 id="integrity-checkpoints" className="text-xl font-bold">
            Puntos de control firmados
          </h2>
          {!result && <LoadingBlock label="Cargando los puntos de control…" />}
          {result && !result.ok && <FailureNotice failure={result.failure} onRetry={list.reload} />}
          {result?.ok && (
            <>
              <DataTable
                dense
                caption="Puntos de control firmados"
                columns={COLUMNS}
                rows={list.items}
                rowKey={(checkpoint) => checkpoint.id}
                emptyText="Aún no se firmó ningún punto de control."
                emptyHelp="El primero se firma cuando la bitácora junta los registros necesarios."
              />
              {list.failure && <FailureNotice failure={list.failure} />}
              {list.hasMore && (
                <div>
                  <Button variant="secondary" busy={list.loading} onClick={() => void list.loadMore()}>
                    {list.loading ? 'Cargando…' : 'Cargar más puntos de control'}
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </>
  )
}
