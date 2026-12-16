import {
  getInstitution,
  INSTITUTION_HISTORY_PATH,
  updateInstitution,
  type Institution,
  type InstitutionCorrection,
} from '@mentorapredict/core/tenant/api'
import {
  AREA_NAMES,
  EDUCATION_MODEL_NAMES,
  FUNDING_NAMES,
  OFFER_TYPE_NAMES,
  REGIME_NAMES,
  tenantRejection,
} from '@mentorapredict/core/tenant/modules'
import { missingForRegistration } from '@mentorapredict/core/tenant/registration'
import { ImagePlus, Pencil } from 'lucide-react'
import { useCallback, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { SaveActions } from '@/app/SaveActions'
import { useWorkspace } from '@/app/workspaceContext'
import { Input } from '@/components/atoms/Input'
import { Select } from '@/components/atoms/Select'
import { Alert } from '@/components/molecules/Alert'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { Field, FieldGroup } from '@/components/molecules/Field'
import { HiddenTitle } from '@/components/molecules/HiddenTitle'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { useToast } from '@/components/molecules/Toast'
import { RecordHistory } from '@/components/organisms/RecordHistory'
import { RecordSheet, RecordValue } from '@/components/templates/RecordSheet'
import { usePageTitle } from '@/pages/usePageTitle'
import { LogoDialog } from './LogoDialog'
import { LogoMark } from './LogoMark'

const toDraft = (data: Institution) => ({
  name: data.name,
  amie: data.amie ?? '',
  funding: data.funding ?? '',
  regime: data.regime ?? '',
  educationModel: data.educationModel ?? '',
  offerType: data.offerType ?? '',
  district: data.district ?? '',
  area: data.area ?? '',
  logo: data.logo ?? '',
})

type Draft = ReturnType<typeof toDraft>

/**
 * Only what changed. A field that is left empty is not sent: the service keeps what it has, and once a
 * data is written it can be corrected but not removed. The logo is the exception: it can be removed.
 */
function toCorrection(draft: Draft, saved: Institution): InstitutionCorrection {
  const before = toDraft(saved)
  const body: Record<string, string> = {}
  for (const field of Object.keys(draft) as (keyof Draft)[]) {
    if (field === 'logo') {
      // Empty removes it.
      if (draft.logo !== before.logo) body.logo = draft.logo
      continue
    }
    const value = field === 'amie' ? draft.amie.trim().toUpperCase() : draft[field].trim()
    if (value && value !== before[field]) body[field] = value
  }
  return body as InstitutionCorrection
}

/** A list that cannot go back to "Sin definir" once it has a value. */
const options = (names: Record<string, string>, saved: string) => (
  <>
    {!saved && <option value="">Sin definir</option>}
    {Object.entries(names).map(([value, label]) => (
      <option key={value} value={value}>
        {label}
      </option>
    ))}
  </>
)

const day = new Intl.DateTimeFormat('es-EC', { dateStyle: 'long', timeZone: 'America/Guayaquil' })

function RegistrationStatus({ institution }: { institution: Institution }) {
  if (institution.registeredAt) {
    return (
      <Alert tone="success" title="Institución registrada">
        <p>Quedó registrada el {day.format(new Date(institution.registeredAt))}.</p>
      </Alert>
    )
  }
  return (
    <Alert tone="info" title="Registro pendiente">
      <p>Para registrar la institución complete: {missingForRegistration(institution).join(', ')}.</p>
    </Alert>
  )
}

const LEAD =
  'Información oficial de la institución de esta instalación. El código AMIE lo asigna el Ministerio de Educación: una vez guardado se puede corregir, no borrar. El logo se cambia con el botón de su esquina. Los cambios quedan en el historial, debajo.'

type ListField = 'funding' | 'regime' | 'educationModel' | 'offerType' | 'area'

function LogoSlot({ logo, onChange }: { logo: string; onChange: () => void }) {
  const action = logo ? 'Cambiar el logo' : 'Agregar un logo'
  const Icon = logo ? Pencil : ImagePlus
  return (
    <div className="relative shrink-0">
      <LogoMark logo={logo || undefined} />
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={action}
        title={action}
        onClick={onChange}
        className="absolute -right-2 -bottom-2 flex size-8 items-center justify-center rounded-full border-2 border-sheet bg-brand text-on-brand hover:bg-brand/90 after:absolute after:-inset-2"
      >
        <Icon className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}

type CheckedInputProps = ComponentProps<typeof Input> & { id: string; invalid: boolean; complaint: string }

/** A text of the record with the complaint that goes with it, once the person tried to save. */
function CheckedInput({ id, invalid, complaint, ...props }: CheckedInputProps) {
  return (
    <RecordValue>
      <Input id={id} {...props} {...(invalid ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {})} />
      {invalid && (
        <p id={`${id}-error`} className="w-full text-sm font-semibold text-danger">
          {complaint}
        </p>
      )}
    </RecordValue>
  )
}

/** Why the last save did not happen. */
function SaveFailure({ result }: { result: ApiResult<Institution> | null }) {
  if (!result || result.ok) return null
  const conflict = result.failure === 'conflict' && { title: 'No se guardaron los datos', body: tenantRejection(result.body) }
  return <FailureNotice failure={result.failure} {...conflict} />
}

function InstitutionForm({ initial }: { initial: Institution }) {
  const api = useApi()
  const toast = useToast()
  const { reloadModules } = useWorkspace()
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(() => toDraft(initial))
  const [asked, setAsked] = useState(false)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<ApiResult<Institution> | null>(null)
  // Grows with every save, so the history is read again.
  const [saves, setSaves] = useState(0)
  const [changingLogo, setChangingLogo] = useState(false)

  const missingName = !draft.name.trim()
  // What was already saved can be corrected, not removed.
  const missingAmie = !!saved.amie && !draft.amie.trim()
  const missingDistrict = !!saved.district && !draft.district.trim()
  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(saved))

  const set = (field: keyof Draft) => (event: { target: { value: string } }) => {
    setDraft((current) => ({ ...current, [field]: event.target.value }))
    setResult(null)
  }

  const discard = () => {
    setDraft(toDraft(saved))
    setAsked(false)
    setResult(null)
  }

  async function save(event?: FormEvent) {
    event?.preventDefault()
    if (sending) return
    setAsked(true)
    if (missingName || missingAmie || missingDistrict) return
    setSending(true)
    setResult(null)
    const answer = await updateInstitution(api, toCorrection(draft, saved))
    setSending(false)
    setResult(answer)
    if (!answer.ok) return
    const registered = !saved.registeredAt && !!answer.data.registeredAt
    setSaved(answer.data)
    setDraft(toDraft(answer.data))
    setAsked(false)
    setSaves((count) => count + 1)
    toast({ message: registered ? 'Datos guardados: la institución quedó registrada' : 'Datos guardados' })
    // The header shows the name of the institution.
    reloadModules()
  }

  const hint = (text: string): ReactNode => <p className="w-full text-sm text-ink-soft">{text}</p>
  const select = (id: string, field: ListField, names: Record<string, string>) => (
    <Select id={id} value={draft[field]} onChange={set(field)} className="w-full max-w-72">
      {options(names, toDraft(saved)[field])}
    </Select>
  )

  return (
    <>
      <SaveActions dirty={dirty} sending={sending} onSave={() => void save()} onDiscard={discard} />

      <SaveFailure result={result} />
      <RecordHistory path={INSTITUTION_HISTORY_PATH} version={saves}>
        <form noValidate onSubmit={(event) => void save(event)} className="flex flex-col gap-4">
          <RecordSheet
            title="Datos de la institución"
            lead={LEAD}
            intro={
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <LogoSlot logo={draft.logo} onChange={() => setChangingLogo(true)} />
                {/* The name goes beside the logo, so that the logo does not leave an empty space. */}
                <div className="min-w-0 flex-1 basis-80">
                  <FieldGroup>
                    <Field label="Nombre de la institución" htmlFor="institution-name">
                      <CheckedInput
                        id="institution-name"
                        value={draft.name}
                        onChange={set('name')}
                        maxLength={200}
                        required
                        invalid={asked && missingName}
                        complaint="Escriba el nombre."
                      />
                    </Field>
                  </FieldGroup>
                </div>
              </div>
            }
            fields={
              <>
                <Field label="Código AMIE" htmlFor="institution-amie">
                  <CheckedInput
                    id="institution-amie"
                    value={draft.amie}
                    onChange={set('amie')}
                    maxLength={20}
                    autoCapitalize="characters"
                    spellCheck={false}
                    invalid={asked && missingAmie}
                    complaint="El código ya registrado no se puede borrar."
                  />
                </Field>
                <Field label="Distrito" htmlFor="institution-district">
                  <CheckedInput
                    id="institution-district"
                    value={draft.district}
                    onChange={set('district')}
                    maxLength={40}
                    invalid={asked && missingDistrict}
                    complaint="El distrito ya registrado no se puede borrar."
                  />
                </Field>
                <Field label="Zona" htmlFor="institution-area">
                  <RecordValue>{select('institution-area', 'area', AREA_NAMES)}</RecordValue>
                </Field>
              </>
            }
            secondary={
              <>
                <Field label="Sostenimiento" htmlFor="institution-funding">
                  <RecordValue>
                    {select('institution-funding', 'funding', FUNDING_NAMES)}
                    {hint('Con el modelo y la oferta, define los periodos de calificación que le corresponden.')}
                  </RecordValue>
                </Field>
                <Field label="Régimen" htmlFor="institution-regime">
                  <RecordValue>{select('institution-regime', 'regime', REGIME_NAMES)}</RecordValue>
                </Field>
                <Field label="Modelo educativo" htmlFor="institution-education-model">
                  <RecordValue>
                    {select('institution-education-model', 'educationModel', EDUCATION_MODEL_NAMES)}
                    {hint('Si no lo registra, cuenta como Hispana.')}
                  </RecordValue>
                </Field>
                <Field label="Tipo de oferta" htmlFor="institution-offer-type">
                  <RecordValue>
                    {select('institution-offer-type', 'offerType', OFFER_TYPE_NAMES)}
                    {hint('Si no lo registra, cuenta como Ordinaria.')}
                  </RecordValue>
                </Field>
              </>
            }
            notice={<RegistrationStatus institution={saved} />}
          />
        </form>
      </RecordHistory>

      {changingLogo && (
        <LogoDialog
          current={draft.logo}
          onApply={(logo) => {
            setDraft((current) => ({ ...current, logo }))
            setResult(null)
          }}
          onClose={() => setChangingLogo(false)}
        />
      )}
    </>
  )
}

export default function InstitutionPage() {
  usePageTitle('Datos de la institución')
  const api = useApi()
  const load = useCallback(() => getInstitution(api), [api])
  const { result, reload } = useQuery(load)

  return (
    <>
      {!result?.ok && <HiddenTitle>Datos de la institución</HiddenTitle>}
      {!result && <LoadingBlock label="Cargando los datos de la institución…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && <InstitutionForm initial={result.data} />}
    </>
  )
}
