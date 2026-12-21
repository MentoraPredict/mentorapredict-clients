import { addNote, MAX_NOTE } from '@mentorapredict/core/history'
import { withoutTrailingSlashes } from '@mentorapredict/core/text'
import { useCallback, useId, useImperativeHandle, useRef, useState, type ChangeEvent, type FormEvent, type Ref } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { SaveActions } from '@/app/SaveActions'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { TextField } from '@/components/molecules/TextField'
import {
  getKeycloakConfiguration,
  KEYCLOAK_HISTORY_PATH,
  restoreKeycloakConfiguration,
  saveKeycloakConfiguration,
  testKeycloakConfiguration,
  type KeycloakConfiguration,
  type KeycloakConfigurationChange,
  type KeycloakProblem,
} from '../identity/api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'

type Action = 'test' | 'save' | 'restore'
type Field = keyof KeycloakConfiguration | 'secret'

interface Outcome {
  action: Action
  result: ApiResult<void>
  retry: () => void
  /** Repeats the request accepting that some accounts stop working, with the reason for it. */
  confirm: (reason: string) => void
}

export interface KeycloakSettingsHandle {
  /** Puts earlier values in the form, without saving them. */
  recover: (values: Record<string, string>) => void
}

const RECOVERABLE = ['baseUrl', 'publicUrl', 'realm', 'clientId'] as const

const EMPTY: KeycloakConfiguration = { baseUrl: '', publicUrl: '', realm: '', clientId: '' }

const PROBLEMS: Record<KeycloakProblem, string> = {
  ADDRESS_NOT_ALLOWED: 'La dirección no está permitida. Use https.',
  SECRET_REQUIRED: 'Escriba el secreto del cliente.',
  UNREACHABLE: 'No se pudo conectar con Keycloak.',
  REALM_NOT_FOUND: 'El realm no existe.',
  PUBLIC_ADDRESS_MISMATCH: 'La dirección pública no es la que Keycloak tiene configurada.',
  CLIENT_REJECTED: 'El identificador del cliente o el secreto no son correctos.',
  MISSING_PERMISSIONS: 'El cliente no tiene permiso para administrar usuarios (manage-users).',
  CALLBACK_NOT_ALLOWED:
    'El cliente no tiene activado el ingreso estándar o no tiene registrada la dirección de retorno.',
}

const QUESTIONS = {
  save: { question: '¿Guardar de todos modos?', accept: 'Guardar de todos modos' },
  restore: { question: '¿Volver a la configuración original de todos modos?', accept: 'Volver de todos modos' },
}

/** The server ignores the final slash of an address. */
const address = (value: string) => withoutTrailingSlashes(value.trim())

/** Only to catch typing mistakes. The server validates. */
const isHttpUrl = (value: string) => /^https?:\/\/[^\s/?#][^\s?#]*$/i.test(value)

function validate(values: KeycloakConfiguration, secret: string, needsSecret: boolean) {
  const url = (value: string) =>
    isHttpUrl(value) ? undefined : 'Escriba una dirección que empiece con http:// o https://.'
  const errors: Partial<Record<Field, string>> = {
    baseUrl: url(values.baseUrl),
    publicUrl: url(values.publicUrl),
    realm: values.realm ? undefined : 'Escriba el nombre del realm.',
    clientId: values.clientId ? undefined : 'Escriba el identificador del cliente.',
    secret: needsSecret && !secret ? 'Escriba el secreto del cliente.' : undefined,
  }
  return errors
}

/** How many accounts would stop working, when that is why the server did not change anything. */
function accountsAtRisk(result: ApiResult<void>) {
  if (result.ok || result.failure !== 'conflict') return null
  const count = (result.body as { accountsThatStopWorking?: unknown } | null)?.accountsThatStopWorking
  return typeof count === 'number' ? count : null
}

function failureTexts(action: Action, result: Extract<ApiResult<void>, { ok: false }>) {
  const kept = action === 'test' ? '' : ' No cambió nada.'
  if (result.failure === 'invalid') {
    return {
      title: 'Datos inválidos',
      body: `Revise las direcciones, el realm, el identificador del cliente y el secreto.${kept}`,
    }
  }
  if (result.failure === 'unprocessable') {
    const reason = (result.body as { reason?: KeycloakProblem } | null)?.reason
    const text = (reason && PROBLEMS[reason]) || 'El servidor no pudo comprobar la configuración.'
    return { title: 'No se comprobó la conexión', body: `${text}${kept}` }
  }
  return {}
}

/** What the field of the secret says, according to whether there is one kept. */
function secretHint(saved: boolean, moved: boolean) {
  if (!saved) return 'No se vuelve a mostrar al guardarlo.'
  return moved ? 'Cambió la dirección interna: escriba el secreto de nuevo.' : 'Vacío: se conserva el secreto guardado.'
}

interface FormNoticesProps {
  restored: boolean
  recovered: boolean
  saved: boolean
}

function FormNotices({ restored, recovered, saved }: FormNoticesProps) {
  return (
    <>
      {restored && <Alert tone="success" focus title="Se volvió a la configuración original" />}
      {recovered && (
        <Alert tone="warning" focus title="Valores anteriores en el formulario">
          <p>
            Todavía no se guardó nada. Pruebe la conexión y guarde; si cambió la dirección interna, escriba de nuevo el
            secreto.
          </p>
        </Alert>
      )}
      {!saved && <p className="font-semibold">No hay una configuración guardada: se usa la de la instalación.</p>}
    </>
  )
}

interface AtRiskProps {
  accounts: number
  question: (typeof QUESTIONS)[keyof typeof QUESTIONS]
  reason: string
  onReason: (value: string) => void
  onConfirm: () => void
  onCancel: () => void
}

/** The server changed nothing: it says how many accounts would stop working and waits for a yes. */
function AccountsAtRisk({ accounts, question, reason, onReason, onConfirm, onCancel }: AtRiskProps) {
  return (
    <Alert
      tone="warning"
      focus
      title={
        accounts === 1
          ? '1 cuenta dejará de poder ingresar con Keycloak.'
          : `${accounts} cuentas dejarán de poder ingresar con Keycloak.`
      }
    >
      <p>{question.question}</p>
      <label className="flex w-full flex-col gap-1 text-sm font-semibold">
        Motivo (opcional, queda en el historial)
        <textarea
          className="min-h-20 rounded-control border border-control bg-sheet px-3 py-2 font-normal text-ink"
          value={reason}
          onChange={(event) => onReason(event.target.value)}
          maxLength={MAX_NOTE}
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <Button variant="danger" onClick={onConfirm}>
          {question.accept}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </Alert>
  )
}

/** A change that the server accepted. Going back to the original says it on the form itself. */
function Accepted({ action }: { action: Action }) {
  if (action === 'test') {
    return (
      <Alert tone="success" focus title="Conexión comprobada">
        <p>Los datos funcionan. Todavía no se guardaron.</p>
      </Alert>
    )
  }
  return action === 'save' ? <Alert tone="success" focus title="Configuración de Keycloak guardada" /> : null
}

interface OutcomeProps {
  outcome: Outcome | null
  reason: string
  onReason: (value: string) => void
  onCancel: () => void
}

/** How the last thing asked of the server ended. */
function KeycloakOutcome({ outcome, reason, onReason, onCancel }: OutcomeProps) {
  if (!outcome) return null
  const { action, result, retry, confirm } = outcome
  if (result.ok) return <Accepted action={action} />
  const accounts = accountsAtRisk(result)
  if (accounts !== null && action !== 'test') {
    return (
      <AccountsAtRisk
        accounts={accounts}
        question={QUESTIONS[action]}
        reason={reason}
        onReason={onReason}
        onConfirm={() => confirm(reason.trim())}
        onCancel={onCancel}
      />
    )
  }
  return <FailureNotice failure={result.failure} {...failureTexts(action, result)} onRetry={retry} />
}

interface ConnectionButtonsProps {
  sending: Action | null
  restorable: boolean
  onTest: () => void
  onRestore: () => void
}

function ConnectionButtons({ sending, restorable, onTest, onRestore }: ConnectionButtonsProps) {
  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="secondary" onClick={onTest} busy={sending === 'test'} disabled={!!sending}>
        {sending === 'test' ? 'Probando…' : 'Probar conexión'}
      </Button>
      {restorable && (
        <Button variant="secondary" onClick={onRestore} busy={sending === 'restore'} disabled={!!sending}>
          {sending === 'restore' ? 'Volviendo…' : 'Volver a la configuración original'}
        </Button>
      )}
    </div>
  )
}

interface KeycloakFormProps {
  initial: KeycloakConfiguration | null
  /** The form was just loaded again after going back to the original configuration. */
  restored: boolean
  onRestored: (reason: string) => void
  onSaved: (reason: string) => void
  ref?: Ref<KeycloakSettingsHandle>
}

function KeycloakForm({ initial, restored, onRestored, onSaved, ref }: KeycloakFormProps) {
  const api = useApi()
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(initial ?? EMPTY)
  // The secret lives only here, while the page is open: never in the storage of the browser.
  const [secret, setSecret] = useState('')
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [sending, setSending] = useState<Action | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [showRestored, setShowRestored] = useState(restored)
  const [reason, setReason] = useState('')
  const [recovered, setRecovered] = useState<readonly string[]>([])
  const form = useRef<HTMLFormElement>(null)
  const formId = useId()

  useImperativeHandle(ref, () => ({
    recover(values) {
      const fields = RECOVERABLE.filter((name) => values[name])
      setDraft((current) => ({ ...current, ...Object.fromEntries(fields.map((name) => [name, values[name]])) }))
      setSecret('')
      setErrors({})
      setOutcome(null)
      setShowRestored(false)
      setRecovered(fields)
    },
  }))

  const dirty = !!secret || JSON.stringify(draft) !== JSON.stringify(saved ?? EMPTY)
  // The saved secret is only used with the internal address it was saved for.
  const moved = !!saved && address(draft.baseUrl) !== address(saved.baseUrl)
  const needsSecret = !saved || moved

  const edit = (change: () => void) => {
    change()
    setOutcome(null)
    setShowRestored(false)
    setRecovered([])
    setReason('')
  }
  const field = (name: keyof KeycloakConfiguration) => ({
    name,
    value: draft[name],
    error: errors[name],
    readOnly: !!sending,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target
      edit(() => setDraft((current) => ({ ...current, [name]: value })))
    },
    autoComplete: 'off',
    spellCheck: false,
    required: true,
    className: recovered.includes(name) ? 'border-warning bg-warning-soft' : undefined,
  })

  async function run(
    action: Action,
    request: (confirmed: boolean) => Promise<ApiResult<void>>,
    done: (reason: string) => void,
    confirmed = false,
    why = '',
  ) {
    if (sending) return
    setSending(action)
    setOutcome(null)
    setShowRestored(false)
    setRecovered([])
    const result = await request(confirmed)
    setSending(null)
    setOutcome({
      action,
      result,
      retry: () => void run(action, request, done, confirmed, why),
      confirm: (given) => void run(action, request, done, true, given),
    })
    if (!result.ok) return
    setReason('')
    done(why)
  }

  function send(action: 'test' | 'save') {
    const values: KeycloakConfiguration = {
      baseUrl: address(draft.baseUrl),
      publicUrl: address(draft.publicUrl),
      realm: draft.realm.trim(),
      clientId: draft.clientId.trim(),
    }
    const typed = secret.trim() ? secret : ''
    const found = validate(values, typed, needsSecret)
    setErrors(found)
    const first = Object.entries(found).find(([, error]) => error)?.[0]
    if (first) return form.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus()

    // Without a secret in the request, the server keeps the saved one.
    const body: KeycloakConfigurationChange = typed ? { ...values, secret: typed } : values
    if (action === 'test') {
      void run('test', () => testKeycloakConfiguration(api, body), () => {})
      return
    }
    void run(
      'save',
      (confirmed) =>
        saveKeycloakConfiguration(api, confirmed ? { ...body, confirmAccountsThatStopWorking: true } : body),
      (why) => {
        setSaved(values)
        setDraft(values)
        setSecret('')
        onSaved(why)
      },
    )
  }

  /** Back to what is saved: the addresses, the realm, the client and no secret. */
  const discard = () =>
    edit(() => {
      setDraft(saved ?? EMPTY)
      setSecret('')
      setErrors({})
    })

  const restore = () => {
    setErrors({})
    void run('restore', (confirmed) => restoreKeycloakConfiguration(api, confirmed), onRestored)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    send('save')
  }

  return (
    <form id={formId} ref={form} noValidate onSubmit={submit} className="flex flex-col gap-4">
      <SaveActions
        dirty={dirty}
        form={formId}
        saveLabel="Guardar configuración"
        sending={sending === 'save'}
        disabled={!!sending}
        onDiscard={discard}
      />
      <FormNotices restored={showRestored} recovered={recovered.length > 0} saved={!!saved} />
      {/* Two columns: the five fields fit in three short rows instead of a tall column. */}
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        <TextField
          label="Dirección interna"
          hint="La que usa el servidor. Cualquier https; con http, solo las autorizadas al instalar."
          type="url"
          {...field('baseUrl')}
        />
        <TextField
          label="Dirección pública"
          hint="La que abre el navegador al ingresar. Ej.: http://localhost:8180."
          type="url"
          {...field('publicUrl')}
        />
        <TextField label="Realm" hint="Ej.: mentora." {...field('realm')} />
        <TextField label="Identificador del cliente" hint="Ej.: identity-service." {...field('clientId')} />
        <TextField
          label="Secreto del cliente"
          name="secret"
          type="password"
          hint={secretHint(!!saved, moved)}
          error={errors.secret}
          value={secret}
          onChange={(event) => edit(() => setSecret(event.target.value))}
          readOnly={!!sending}
          // So the browser does not fill it with a password it remembers.
          autoComplete="new-password"
          required={needsSecret}
        />
      </div>

      <KeycloakOutcome
        outcome={outcome}
        reason={reason}
        onReason={setReason}
        onCancel={() => {
          setOutcome(null)
          setReason('')
        }}
      />

      <ConnectionButtons sending={sending} restorable={!!saved} onTest={() => send('test')} onRestore={restore} />
    </form>
  )
}

/** A reason that the server did not keep, so the person does not lose it. */
function LostReason({ reason }: { reason: string }) {
  if (!reason) return null
  return (
    <Alert tone="warning" title="El cambio se hizo, pero no se guardó el motivo">
      <p>Añádalo como nota en el historial:</p>
      <p className="break-words whitespace-pre-line">{reason}</p>
    </Alert>
  )
}

interface KeycloakSettingsProps {
  /** The Keycloak provider whose connection this is. */
  /** After the configuration changed, and after the reason for it was kept. */
  onChanged: () => void
  ref?: Ref<KeycloakSettingsHandle>
}

/** Connection of identity-service with Keycloak. Only the administrator reaches this form. */
export function KeycloakSettings({ onChanged, ref }: KeycloakSettingsProps) {
  const api = useApi()
  const load = useCallback(() => getKeycloakConfiguration(api), [api])
  const { result, reload } = useQuery(load)
  const [restored, setRestored] = useState(false)
  const missing = result && !result.ok && result.failure === 'not-found'
  const [lostReason, setLostReason] = useState('')

  const afterChange = async (reason: string) => {
    setLostReason('')
    if (reason && !(await addNote(api, KEYCLOAK_HISTORY_PATH, reason)).ok) setLostReason(reason)
    onChanged()
  }

  const afterRestore = (reason: string) => {
    setRestored(true)
    reload()
    void afterChange(reason)
  }

  return (
    <div className="flex flex-col gap-4">
      <Alert title="Sobre las cuentas existentes">
        <p>
          La institución tiene una sola conexión, que comparten todos sus métodos Keycloak. Configurar Keycloak no migra ni vincula las cuentas existentes: si un cambio deja cuentas sin poder ingresar, se avisa cuántas antes de
          guardar, y se enlazan de nuevo desde cada usuario con «Enlazar con Keycloak». Cambiar la configuración puede interrumpir los ingresos en curso.
        </p>
      </Alert>
      <LostReason reason={lostReason} />
      {!result && <LoadingBlock label="Cargando la configuración de Keycloak…" />}
      {result && !result.ok && !missing && <FailureNotice failure={result.failure} onRetry={reload} />}
      {(result?.ok || missing) && (
        <KeycloakForm
          initial={result.ok ? result.data : null}
          restored={restored}
          onRestored={afterRestore}
          onSaved={(reason) => void afterChange(reason)}
          ref={ref}
        />
      )}
    </div>
  )
}
