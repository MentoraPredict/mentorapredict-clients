import { useCallback, useState, type FormEvent, type ReactNode } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { useWorkspace } from '@/app/workspaceContext'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { TextField } from '@/components/molecules/TextField'
import {
  getUserKeycloakAccount,
  linkKeycloakAccount,
  searchKeycloakAccounts,
  unlinkKeycloakAccount,
  type KeycloakAccount,
  type KeycloakLinkReason,
} from '../identity/api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'

type Failed = Extract<ApiResult<void>, { ok: false }>

const REASONS: Record<KeycloakLinkReason, { title: string; body: string }> = {
  USER_NOT_FOUND: { title: 'Usuario no encontrado', body: 'Su institución no tiene ese usuario.' },
  ACCOUNT_NOT_FOUND: { title: 'La cuenta ya no existe', body: 'Keycloak ya no tiene esa cuenta. Búsquela de nuevo.' },
  ACCOUNT_IN_USE: { title: 'Cuenta ocupada', body: 'La cuenta ya está enlazada con otro usuario.' },
}

function failureTexts({ failure, body }: Failed) {
  const reason = (body as { reason?: KeycloakLinkReason } | null)?.reason
  if (reason && REASONS[reason]) return REASONS[reason]
  // Removing a link answers "not found" only for the user.
  return failure === 'not-found' ? REASONS.USER_NOT_FOUND : {}
}

const fullName = ({ firstName, lastName }: KeycloakAccount) => [firstName, lastName].filter(Boolean).join(' ')

interface SearchProps {
  userId: string
  disabled: boolean
  onChoose: (account: KeycloakAccount) => void
}

function AccountSearch({ userId, disabled, onChoose }: SearchProps) {
  const api = useApi()
  const [query, setQuery] = useState('')
  const [error, setError] = useState<string>()
  const [searching, setSearching] = useState(false)
  const [result, setResult] = useState<ApiResult<{ accounts: KeycloakAccount[] }> | null>(null)

  const search = async (event: FormEvent) => {
    event.preventDefault()
    if (searching) return
    const value = query.trim()
    if (!value) return setError('Escriba el usuario o el correo.')
    setError(undefined)
    setResult(null)
    setSearching(true)
    setResult(await searchKeycloakAccounts(api, value))
    setSearching(false)
  }

  return (
    <>
      <form noValidate onSubmit={(event) => void search(event)} className="flex flex-col gap-5">
        <TextField
          label="Cuenta de Keycloak"
          hint="El usuario o el correo exactos."
          error={error}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setResult(null)
          }}
          maxLength={255}
          autoComplete="off"
          spellCheck={false}
          required
        />
        <div>
          <Button type="submit" variant="secondary" busy={searching} disabled={disabled}>
            {searching ? 'Buscando…' : 'Buscar cuenta'}
          </Button>
        </div>
      </form>

      {result && !result.ok && <FailureNotice failure={result.failure} />}
      {result?.ok && result.data.accounts.length === 0 && (
        <p role="status">No hay ninguna cuenta con ese usuario o correo.</p>
      )}
      {result?.ok && result.data.accounts.length > 0 && (
        <ul aria-label="Cuentas encontradas" className="flex flex-col">
          {result.data.accounts.map((account) => (
            <li key={account.subject} className="flex flex-wrap items-center gap-3 border-t border-line py-3">
              <div className="min-w-0 flex-1 break-words">
                <p className="font-semibold">{account.username}</p>
                <p className="text-sm text-ink-soft">{[fullName(account), account.email].filter(Boolean).join(' · ')}</p>
                {account.linkedUserId && (
                  <p className="text-sm font-semibold text-warning">
                    {account.linkedUserId === userId
                      ? 'Es la cuenta enlazada ahora.'
                      : 'Ya está enlazada con otro usuario.'}
                  </p>
                )}
              </div>
              <Button
                variant="secondary"
                aria-label={`Elegir ${account.username}`}
                disabled={disabled || !!account.linkedUserId}
                onClick={() => onChoose(account)}
              >
                Elegir
              </Button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function Unframed({ children }: { className?: string; children: ReactNode }) {
  return <div>{children}</div>
}

interface UserLinkProps {
  userId: string
  label: string
  onChanged: () => void
  /** In its own card. Inside a dialog, which is already a frame, it goes without it. */
  framed?: boolean
}

/** The link of one user with an account of Keycloak: read, create, replace or remove it. */
export function UserLink({ userId, label, onChanged, framed = true }: UserLinkProps) {
  const api = useApi()
  const { claims } = useWorkspace()
  const load = useCallback(() => getUserKeycloakAccount(api, userId), [api, userId])
  const { result, reload } = useQuery(load)
  /** What the administrator is about to do: link one account, or remove the link. */
  const [pending, setPending] = useState<KeycloakAccount | 'unlink' | null>(null)
  const [sending, setSending] = useState(false)
  const [outcome, setOutcome] = useState<{ done: string } | Failed | null>(null)
  const own = userId === claims.sub.toLowerCase()

  const unlinked = !!result && !result.ok && result.failure === 'not-found'
  const link = result?.ok ? result.data : null

  const confirm = async () => {
    if (!pending || sending) return
    setSending(true)
    setOutcome(null)
    const answer =
      pending === 'unlink'
        ? await unlinkKeycloakAccount(api, userId)
        : await linkKeycloakAccount(api, userId, pending.subject)
    setSending(false)
    setPending(null)
    if (!answer.ok) return setOutcome(answer)
    setOutcome({ done: pending === 'unlink' ? 'Enlace quitado' : 'Cuentas enlazadas' })
    reload()
    onChanged()
  }

  const choose = (next: KeycloakAccount | 'unlink') => {
    setOutcome(null)
    setPending(next)
  }

  const Frame = framed ? Card : Unframed

  return (
    <Frame className="max-w-2xl p-6">
      <section aria-labelledby="link-title" className="flex flex-col gap-5">
        <h2 id="link-title" className="text-xl font-bold break-all">
          Enlace de {label}
        </h2>

        {outcome && 'done' in outcome && <Alert tone="success" focus title={outcome.done} />}
        {outcome && !('done' in outcome) && <FailureNotice failure={outcome.failure} {...failureTexts(outcome)} />}

        {!result && <LoadingBlock label="Cargando el enlace actual…" />}
        {result && !result.ok && !unlinked && <FailureNotice failure={result.failure} onRetry={reload} />}
        {unlinked && <p>No tiene ninguna cuenta de Keycloak enlazada.</p>}
        {link && (
          <div className="flex flex-col items-start gap-3">
            {link.found ? (
              <p className="break-all">
                Cuenta enlazada: <strong>{link.username ?? link.subject}</strong>
                {link.email && ` · ${link.email}`}
              </p>
            ) : (
              <Alert tone="warning" title="Esta cuenta ya no existe en el Keycloak actual">
                <p className="font-mono text-sm break-all">{link.subject}</p>
              </Alert>
            )}
            <Button variant="secondary" disabled={sending || !!pending} onClick={() => choose('unlink')}>
              Quitar enlace
            </Button>
          </div>
        )}

        {pending && (
          <Alert
            tone="warning"
            focus
            title={pending === 'unlink' ? 'Confirme que quiere quitar el enlace' : 'Confirme el enlace'}
          >
            {pending === 'unlink' ? (
              <p>Se cerrarán las sesiones de {label} y dejará de ingresar con esa cuenta.</p>
            ) : (
              <>
                <p className="break-all">
                  Va a enlazar a {label} con la cuenta <strong>{pending.username}</strong>.
                </p>
                {link && <p className="font-semibold">Ya tiene otro enlace: se reemplaza y se cierran sus sesiones.</p>}
              </>
            )}
            {own && (pending === 'unlink' || link) && (
              <p className="font-semibold">Es su propia cuenta: su sesión actual también se cerrará.</p>
            )}
            <div className="flex flex-wrap gap-3">
              <Button variant={pending === 'unlink' ? 'danger' : 'primary'} busy={sending} onClick={() => void confirm()}>
                {pending === 'unlink' ? 'Sí, quitar el enlace' : 'Enlazar cuentas'}
              </Button>
              <Button variant="secondary" disabled={sending} onClick={() => setPending(null)}>
                Cancelar
              </Button>
            </div>
          </Alert>
        )}

        {/* Without knowing the current link, nobody could be warned that it is replaced. */}
        {(link || unlinked) && (
          <AccountSearch userId={userId} disabled={sending || !!pending} onChoose={choose} />
        )}
      </section>
    </Frame>
  )
}
