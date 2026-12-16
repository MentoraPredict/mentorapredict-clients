import { getInstitution, listParameters, type Institution, type ParameterList } from '@mentorapredict/core/tenant/api'
import { AREA_NAMES, EDUCATION_MODEL_NAMES, FUNDING_NAMES, OFFER_TYPE_NAMES, REGIME_NAMES } from '@mentorapredict/core/tenant/modules'
import { PERIOD_TYPE_NAMES } from '@mentorapredict/core/tenant/periods'
import { useCallback } from 'react'
import { Alert } from '@/components/molecules/Alert'
import { DataList } from '@/components/molecules/DataList'
import { PageHeader } from '@/components/molecules/PageHeader'
import { useApi } from '@/workspace/SessionContext'
import { Loaded } from '../shared/Loaded'
import { useLoad } from '../shared/useLoad'

const UNSET = 'Sin registrar'

const named = <K extends string>(names: Record<K, string>, value: K | undefined) => (value ? names[value] : UNSET)

const dataOf = (institution: Institution) =>
  [
    ['Nombre', institution.name],
    ['Código AMIE', institution.amie ?? UNSET],
    ['Sostenimiento', named(FUNDING_NAMES, institution.funding)],
    ['Régimen', named(REGIME_NAMES, institution.regime)],
    ['Modelo educativo', named(EDUCATION_MODEL_NAMES, institution.educationModel)],
    ['Oferta', named(OFFER_TYPE_NAMES, institution.offerType)],
    ['Distrito', institution.district ?? UNSET],
    ['Zona', named(AREA_NAMES, institution.area)],
    ['Estado', institution.status === 'ACTIVE' ? 'Activa' : 'Suspendida'],
  ] as const

function periodsOf({ parameters }: ParameterList) {
  const current = parameters.find((parameter) => parameter.code === 'GRADING_PERIODS')?.current
  if (!current) return UNSET
  return `${current.value.count} periodos · ${PERIOD_TYPE_NAMES[current.value.type]}`
}

/** What the institution has registered. It is corrected on the web. */
export function InstitutionScreen() {
  const api = useApi()
  const loadInstitution = useCallback(() => getInstitution(api), [api])
  const loadParameters = useCallback(() => listParameters(api), [api])
  const institution = useLoad(loadInstitution)
  const parameters = useLoad(loadParameters)

  return (
    <>
      <PageHeader title="Datos de la institución" lead="Lo que está registrado hoy." />
      <Alert tone="info" title="Solo consulta en el teléfono" body="Para corregir los datos o cambiar los periodos use la web." />
      <Loaded query={institution} label="Cargando la institución…">
        {(data) => <DataList rows={dataOf(data)} />}
      </Loaded>
      <Loaded query={parameters} label="Cargando los periodos…">
        {(data) => <DataList rows={[['Periodos de calificación', periodsOf(data)]]} />}
      </Loaded>
    </>
  )
}
