import { getInstitution, updateInstitution, type Institution } from '@mentorapredict/core/tenant/api'
import { AREA_NAMES, FUNDING_NAMES, REGIME_NAMES, tenantRejection } from '@mentorapredict/core/tenant/modules'
import { useCallback, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { useWorkspace } from '@/app/workspaceContext'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { SelectField } from '@/components/molecules/SelectField'
import { TextField } from '@/components/molecules/TextField'
import { usePageTitle } from '@/pages/usePageTitle'
import { FailureNotice } from '../identity/FailureNotice'
import { LoadingBlock } from '../identity/LoadingBlock'

const toDraft = (data: Institution) => ({
  name: data.name,
  amie: data.amie ?? '',
  funding: data.funding ?? '',
  regime: data.regime ?? '',
  district: data.district ?? '',
  area: data.area ?? '',
})

type Draft = ReturnType<typeof toDraft>

const toRequest = (draft: Draft): Institution => ({
  name: draft.name.trim(),
  amie: draft.amie.trim().toUpperCase() || null,
  funding: (draft.funding || null) as Institution['funding'],
  regime: (draft.regime || null) as Institution['regime'],
  district: draft.district.trim() || null,
  area: (draft.area || null) as Institution['area'],
})

const options = (names: Record<string, string>) => (
  <>
    <option value="">Sin definir</option>
    {Object.entries(names).map(([value, label]) => (
      <option key={value} value={value}>
        {label}
      </option>
    ))}
  </>
)

function InstitutionForm({ initial }: { initial: Institution }) {
  const api = useApi()
  const { reloadModules } = useWorkspace()
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(() => toDraft(initial))
  const [asked, setAsked] = useState(false)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<ApiResult<Institution> | null>(null)

  const missingName = !draft.name.trim()
  // A code that was already saved can be corrected, not removed.
  const missingAmie = !!saved.amie && !draft.amie.trim()
  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(saved))

  const set = (field: keyof Draft) => (event: { target: { value: string } }) => {
    setDraft((current) => ({ ...current, [field]: event.target.value }))
    setResult(null)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (sending) return
    setAsked(true)
    if (missingName || missingAmie) return
    setSending(true)
    setResult(null)
    const answer = await updateInstitution(api, toRequest(draft))
    setSending(false)
    setResult(answer)
    if (!answer.ok) return
    setSaved(answer.data)
    setDraft(toDraft(answer.data))
    setAsked(false)
    // The header shows the name of the institution.
    reloadModules()
  }

  return (
    <>
      {result?.ok && <Alert tone="success" focus title="Datos guardados" />}
      {result && !result.ok && (
        <FailureNotice
          failure={result.failure}
          {...(result.failure === 'conflict' && { title: 'No se guardaron los datos', body: tenantRejection(result.body) })}
        />
      )}
      <Card className="max-w-2xl p-6">
        <form noValidate onSubmit={(event) => void save(event)} className="flex flex-col gap-5">
          <TextField label="Nombre de la institución" value={draft.name} onChange={set('name')} maxLength={200} required error={asked && missingName ? 'Escriba el nombre.' : undefined} />
          <TextField
            label="Código AMIE"
            hint="Lo asigna el Ministerio de Educación. Una vez guardado se puede corregir, no borrar."
            value={draft.amie}
            onChange={set('amie')}
            maxLength={20}
            autoCapitalize="characters"
            spellCheck={false}
            error={asked && missingAmie ? 'El código ya registrado no se puede borrar.' : undefined}
          />
          <SelectField label="Sostenimiento" value={draft.funding} onChange={set('funding')}>
            {options(FUNDING_NAMES)}
          </SelectField>
          <SelectField label="Régimen" value={draft.regime} onChange={set('regime')}>
            {options(REGIME_NAMES)}
          </SelectField>
          <TextField label="Distrito" value={draft.district} onChange={set('district')} maxLength={40} />
          <SelectField label="Zona" value={draft.area} onChange={set('area')}>
            {options(AREA_NAMES)}
          </SelectField>
          <div>
            <Button type="submit" busy={sending} disabled={!dirty}>
              {sending ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          </div>
        </form>
      </Card>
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
      <PageHeader title="Datos de la institución" lead="Información oficial de la institución de esta instalación." />
      {!result && <LoadingBlock label="Cargando los datos de la institución…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && <InstitutionForm initial={result.data} />}
    </>
  )
}
