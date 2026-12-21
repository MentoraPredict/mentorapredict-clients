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

type LinkResult = { done: string } | Failed
type Choice = KeycloakAccount | 'unlink'

function LinkOutcome({ outcome }: { outcome: LinkResult | null }) {
  if (!outcome) return null
  if ('done' in outcome) return <Alert tone="success" focus title={outcome.done} />
  return <FailureNotice failure={outcome.failure} {...failureTexts(outcome)} />
}

interface LinkStateProps {
  result: ApiResult<unknown> | null
  unlinked: boolean
  onRetry: () => void
}

/** While there is no link to show: it is loading, it could not be read or there is none. */
function LinkState({ result, unlinked, onRetry }: LinkStateProps) {
  if (!result) return <LoadingBlock label="Cargando el enlace actual…" />
  if (unlinked) return <p>No tiene ninguna cuenta de Keycloak enlazada.</p>
  return result.ok ? null : <FailureNotice failure={result.failure} onRetry={onRetry} />
}

type Link = Extract<Awaited<ReturnType<typeof getUserKeycloakAccount>>, { ok: true }>['data']

function CurrentLink({ link, disabled, onUnlink }: { link: Link; disabled: boolean; onUnlink: () => void }) {
  return (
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
      <Button variant="secondary" disabled={disabled} onClick={onUnlink}>
        Quitar enlace
      </Button>
    </div>
  )
}

interface ConfirmationProps {
  pending: Choice
  label: string
  /** Whether there is a link that the new one replaces. */
  linked: boolean
  own: boolean
  sending: boolean
  onConfirm: () => void
  onCancel: () => void
}

function Confirmation({ pending, label, linked, own, sending, onConfirm, onCancel }: ConfirmationProps) {
  const unlinking = pending === 'unlink'
  return (
    <Alert tone="warning" focus title={unlinking ? 'Confirme que quiere quitar el enlace' : 'Confirme el enlace'}>
      {pending === 'unlink' ? (
        <p>Se cerrarán las sesiones de {label} y dejará de ingresar con esa cuenta.</p>
      ) : (
        <>
          <p className="break-all">
            Va a enlazar a {label} con la cuenta <strong>{pending.username}</strong>.
          </p>
          {linked && <p className="font-semibold">Ya tiene otro enlace: se reemplaza y se cierran sus sesiones.</p>}
        </>
      )}
      {own && (unlinking || linked) && (
        <p className="font-semibold">Es su propia cuenta: su sesión actual también se cerrará.</p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button variant={unlinking ? 'danger' : 'primary'} busy={sending} onClick={onConfirm}>
          {unlinking ? 'Sí, quitar el enlace' : 'Enlazar cuentas'}
        </Button>
        <Button variant="secondary" disabled={sending} onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </Alert>
  )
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
  const [pending, setPending] = useState<Choice | null>(null)
  const [sending, setSending] = useState(false)
  const [outcome, setOutcome] = useState<LinkResult | null>(null)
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

  const choose = (next: Choice) => {
    setOutcome(null)
    setPending(next)
  }

  const Frame = framed ? Card : Unframed
  const busy = sending || !!pending

  return (
    <Frame className="max-w-2xl p-6">
      <section aria-labelledby="link-title" className="flex flex-col gap-5">
        <h2 id="link-title" className="text-xl font-bold break-all">
          Enlace de {label}
        </h2>

        <LinkOutcome outcome={outcome} />
        <LinkState result={result} unlinked={unlinked} onRetry={reload} />
        {link && <CurrentLink link={link} disabled={busy} onUnlink={() => choose('unlink')} />}
        {pending && (
          <Confirmation
            pending={pending}
            label={label}
            linked={!!link}
            own={own}
            sending={sending}
            onConfirm={() => void confirm()}
            onCancel={() => setPending(null)}
          />
        )}

        {/* Without knowing the current link, nobody could be warned that it is replaced. */}
        {(link || unlinked) && (
          <AccountSearch userId={userId} disabled={busy} onChoose={choose} />
        )}
      </section>
    </Frame>
  )
}
