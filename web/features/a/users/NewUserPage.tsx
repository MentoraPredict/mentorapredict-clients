import { useSearchParams } from 'react-router'
import { usePageTitle } from '@/pages/usePageTitle'
import { CreateAccountForm } from '../accounts/CreateAccountForm'
import { CreateAdministrativeAccountForm } from '../accounts/CreateAdministrativeAccountForm'
import { CreateLocalAccountForm } from '../accounts/CreateLocalAccountForm'

const KINDS = [
  { id: 'local', label: 'Cuenta local', hint: 'Con usuario y una contraseña temporal que usted entrega.' },
  { id: 'email', label: 'Invitación por correo', hint: 'La persona recibe una invitación para crear su acceso.' },
  { id: 'admin', label: 'Cuenta administrativa', hint: 'Sin persona registrada: solo para administrar el sistema.' },
] as const

/**
 * One place to create a user, on the same sheet as the page of a user (`RecordSheet`). The kind is in the address
 * (`?type=`), so a link can open it; the choice sits at the top of the sheet and each kind brings its fields.
 */
export default function NewUserPage() {
  usePageTitle('Nuevo usuario')
  const [params, setParams] = useSearchParams()
  const kind = KINDS.find(({ id }) => id === params.get('type'))?.id ?? 'local'

  const chooser = (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-semibold">Tipo de cuenta</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {KINDS.map(({ id, label, hint }) => (
          // eslint-disable-next-line jsx-a11y/label-has-associated-control -- the text is in the spans that hold the label and the hint.
          <label
            key={id}
            className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-card border p-4 ${kind === id ? 'border-brand bg-brand-soft' : 'border-line hover:bg-canvas'}`}
          >
            <input
              type="radio"
              name="kind"
              className="mt-1 size-4 accent-brand"
              checked={kind === id}
              onChange={() => setParams({ type: id }, { replace: true })}
            />
            <span>
              <span className="block font-semibold">{label}</span>
              <span className="block text-sm text-ink-soft">{hint}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )

  if (kind === 'admin') return <CreateAdministrativeAccountForm intro={chooser} />
  return kind === 'local' ? <CreateLocalAccountForm intro={chooser} /> : <CreateAccountForm intro={chooser} />
}
