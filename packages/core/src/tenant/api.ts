import type { ApiClient } from '../api'
import type {
  Institution,
  InstitutionCorrection,
  Installation,
  ModuleSetting,
  ModuleSettingsResponse,
  ParameterChange,
  ParameterCode,
  ParameterHistory,
  ParameterList,
  ParameterVersion,
} from './contract'

export type {
  Area,
  EducationModel,
  Funding,
  GradingPeriods,
  GradingPeriodsType,
  Institution,
  InstitutionCorrection,
  Installation,
  ModuleSetting,
  OfferType,
  Parameter,
  ParameterChange,
  ParameterCode,
  ParameterHistory,
  ParameterList,
  ParameterVersion,
  Regime,
} from './contract'

// The institution is never sent: the server takes it from the token.
export const getInstallation = (api: ApiClient) => api.send<Installation>('GET', '/v1/modules')

export const getModuleSettings = (api: ApiClient) => api.send<ModuleSettingsResponse>('GET', '/v1/module-settings')

export const setModuleEnabled = (api: ApiClient, code: string, enabled: boolean) =>
  api.send<ModuleSetting>('PUT', `/v1/modules/${encodeURIComponent(code)}`, { enabled })

export const getInstitution = (api: ApiClient) => api.send<Institution>('GET', '/v1/institution')

/** Changes to the data of the institution and the notes of the people (proposal: tenant-service does not have it yet). */
export const INSTITUTION_HISTORY_PATH = '/v1/institution/history'

/** Changes to a module (turned on or off) and the notes of the people (proposal). */
export const moduleHistoryPath = (code: string) => `/v1/modules/${encodeURIComponent(code)}/history`

/** Completes or corrects the data: a field that is not sent does not change. */
export const updateInstitution = (api: ApiClient, body: InstitutionCorrection) =>
  api.send<Institution>('PATCH', '/v1/institution', body)

export const listParameters = (api: ApiClient) => api.send<ParameterList>('GET', '/v1/parameters')

/** The version that ruled a parameter on a day (`at`, as YYYY-MM-DD; today without it). A day before the first version is 404. */
export const readParameterAt = (api: ApiClient, code: ParameterCode, at?: string) =>
  api.send<ParameterVersion>('GET', `/v1/parameters/${encodeURIComponent(code)}${at ? `?at=${encodeURIComponent(at)}` : ''}`)

/** Every version of a parameter, the archived ones too. Only the administrator can read it. */
export const getParameterHistory = (api: ApiClient, code: ParameterCode) =>
  api.send<ParameterHistory>('GET', `/v1/parameters/${encodeURIComponent(code)}/history`)

/** Adds a version: it never changes a previous one. */
export const changeParameter = (api: ApiClient, code: ParameterCode, body: ParameterChange) =>
  api.send<ParameterVersion>('PUT', `/v1/parameters/${encodeURIComponent(code)}`, body)

/** Archives a version that does not rule yet, so that a corrected one can start the same day. */
export const archiveParameterVersion = (api: ApiClient, code: ParameterCode, validFrom: string) =>
  api.send<ParameterVersion>(
    'POST',
    `/v1/parameters/${encodeURIComponent(code)}/versions/${encodeURIComponent(validFrom)}/archive`,
  )

/** The installation of an answer, or null when it cannot be known: then no optional module shows. */
export async function readInstallation(api: ApiClient): Promise<Installation | null> {
  const result = await getInstallation(api)
  if (!result.ok || !Array.isArray(result.data?.activeModules)) return null
  const { institutionName, activeModules } = result.data
  return { institutionName: typeof institutionName === 'string' ? institutionName : null, activeModules }
}
