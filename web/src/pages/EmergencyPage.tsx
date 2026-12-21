import type { EmergencyEnrollment, EmergencyFailure } from '@mentorapredict/core/identity/emergency'
import { useContext, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { useAuth } from '@/auth/authContext'
import { SignInOptionsContext, type EmergencyAccess } from '@/auth/signInOptions'
import { SIGN_IN_PATH } from '@/auth/signInPath'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { TextField } from '@/components/molecules/TextField'
import { SignInTemplate } from '@/components/templates/SignInTemplate'
import { usePageTitle } from './usePageTitle'

/** No cause is given for a rejection, so the text does not guess one. */
const FAILURES: Record<EmergencyFailure, string> = {
  rejected: 'No se pudo completar. Revise los datos y el código. Tras cinco fallos seguidos la cuenta se bloquea quince minutos.',
  invalid: 'Hay un dato mal escrito. Revise el formulario.',
  'invalid-password': 'El usuario o la contraseña no cumplen las reglas: la contraseña va de 14 a 128 caracteres.',
  unavailable: 'El servicio no está disponible. Intente de nuevo en unos minutos.',
  unexpected: 'El servidor respondió algo que no se esperaba.',
}

const CODE = /^\d{6}$/

const EMPTY = { username: '', password: '', code: '', activationSecret: '' }
type Draft = typeof EMPTY

type Step = 'sign-in' | 'activate' | 'confirm' | 'active'

/** The fields that each step asks for. */
const FIELDS: Record<Exclude<Step, 'active'>, readonly (keyof Draft)[]> = {
  'sign-in': ['username', 'password', 'code'],
  activate: ['username', 'activationSecret', 'password'],
  confirm: ['code'],
}

const LABELS: Record<keyof Draft, string> = {
  username: 'Usuario',
  password: 'Contraseña',
  code: 'Código de seis dígitos',
  activationSecret: 'Secreto de instalación',
}

const SUBMIT = { 'sign-in': 'Ingresar', activate: 'Crear la cuenta', confirm: 'Activar la cuenta' }

const isFilled = (key: keyof Draft, value: string) => (key === 'code' ? CODE.test(value) : value.trim() !== '')

interface FieldProps {
  name: keyof Draft
  value: string
  asked: boolean
  onChange: (value: string) => void
}

function EmergencyField({ name, value, asked, onChange }: FieldProps) {
  const secret = name === 'password' || name === 'activationSecret'
  const complaint = name === 'code' ? 'Escriba los seis dígitos.' : 'Complete este campo.'
  return (
    <TextField
      label={LABELS[name]}
      type={secret ? 'password' : 'text'}
      inputMode={name === 'code' ? 'numeric' : undefined}
      maxLength={name === 'code' ? 6 : 128}
      autoComplete={name === 'code' ? 'one-time-code' : 'off'}
      autoCapitalize="none"
      spellCheck={false}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      error={asked && !isFilled(name, value) ? complaint : undefined}
    />
  )
}

/** The second factor, shown once, to add it to an authenticator application. */
function Enrollment({ data }: { data: EmergencyEnrollment }) {
  return (
    <Alert tone="warning" title="Guarde el segundo factor: solo se muestra una vez">
      <p>Añada esta clave a su aplicación autenticadora y escriba el código que le dé.</p>
      <code className="text-sm break-all">{data.secret}</code>
      <a href={data.provisioningUri} className="font-semibold text-brand underline">
        Abrir en la aplicación autenticadora
      </a>
    </Alert>
  )
}

function useEmergencyForm(access: EmergencyAccess) {
  const [step, setStep] = useState<Step>('sign-in')
  const [draft, setDraft] = useState(EMPTY)
  const [enrollment, setEnrollment] = useState<EmergencyEnrollment | null>(null)
  const [asked, setAsked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<EmergencyFailure | null>(null)

  const go = (next: Step) => {
    setStep(next)
    setAsked(false)
    setFailure(null)
  }
  const set = (key: keyof Draft) => (value: string) => setDraft((previous) => ({ ...previous, [key]: value }))

  const actions = {
    async 'sign-in'() {
      const result = await access.api.signIn({ username: draft.username.trim(), password: draft.password, code: draft.code })
      if (!result.ok) return setFailure(result.failure)
      if (!access.enter(result.data.accessToken, result.data.expiresAt)) setFailure('unexpected')
    },
    async activate() {
      const result = await access.api.begin({ username: draft.username.trim(), activationSecret: draft.activationSecret, password: draft.password })
      if (!result.ok) return setFailure(result.failure)
      setEnrollment(result.data)
      // The installation secret is no longer needed: it does not stay in the page.
      set('activationSecret')('')
      go('confirm')
    },
    async confirm() {
      const result = await access.api.confirm({ username: draft.username.trim(), password: draft.password, code: draft.code })
      if (!result.ok) return setFailure(result.failure)
      setEnrollment(null)
      setDraft(EMPTY)
      go('active')
    },
  }

  async function send(event: FormEvent) {
    event.preventDefault()
    if (step === 'active' || busy) return
    setAsked(true)
    setFailure(null)
    if (!FIELDS[step].every((key) => isFilled(key, draft[key]))) return
    setBusy(true)
    await actions[step]()
    setBusy(false)
  }

  const restart = (next: Step) => {
    setDraft(EMPTY)
    setEnrollment(null)
    go(next)
  }

  return { step, draft, set, enrollment, asked, busy, failure, send, restart }
}

function EmergencyForm({ access }: { access: EmergencyAccess }) {
  const form = useEmergencyForm(access)
  const { step } = form

  return (
    <>
      {step === 'active' && <Alert tone="success" title="La cuenta de emergencia quedó activa" focus />}
      {step !== 'active' && (
        // With "post", the password never reaches the address, not even if the script failed.
        <form method="post" noValidate aria-label="Acceso de emergencia" onSubmit={(event) => void form.send(event)} className="flex w-full flex-col gap-4">
          {form.enrollment && <Enrollment data={form.enrollment} />}
          {form.failure && <Alert tone="danger" title={FAILURES[form.failure]} focus />}
          {FIELDS[step].map((name) => (
            <EmergencyField key={name} name={name} value={form.draft[name]} asked={form.asked} onChange={form.set(name)} />
          ))}
          <Button type="submit" className="w-full" busy={form.busy}>
            {SUBMIT[step]}
          </Button>
        </form>
      )}
      <Button variant="secondary" className="w-full" onClick={() => form.restart(step === 'sign-in' ? 'activate' : 'sign-in')}>
        {step === 'sign-in' ? 'Activar la cuenta por primera vez' : 'Ir al ingreso de emergencia'}
      </Button>
    </>
  )
}

/**
 * The way in when no other method works: a local account with a second factor. Its session is of five
 * minutes, with the role of administrator, and it cannot be renewed.
 */
export function EmergencyPage() {
  usePageTitle('Acceso de emergencia')
  const { state } = useAuth()
  const { emergency } = useContext(SignInOptionsContext)
  if (state.status === 'authenticated') return <Navigate to="/" replace />

  return (
    <SignInTemplate>
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-2xl font-bold">Acceso de emergencia</h1>
        <p className="text-ink-soft">Solo para cuando fallan las demás formas de ingreso. La sesión dura cinco minutos y cada intento queda registrado.</p>
      </div>
      {emergency ? <EmergencyForm access={emergency} /> : <Alert tone="info" title="El acceso de emergencia no está disponible aquí" />}
      <Link to={SIGN_IN_PATH} className="text-sm font-semibold text-brand underline">
        Volver al ingreso
      </Link>
    </SignInTemplate>
  )
}
