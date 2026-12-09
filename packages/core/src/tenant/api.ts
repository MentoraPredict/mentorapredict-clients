import type { ApiClient } from '../api'
import type { Institution, Installation, ModuleSetting, ModuleSettingsResponse } from './contract'

export type { Area, Funding, Institution, Installation, ModuleSetting, Regime } from './contract'

// The institution is never sent: the server takes it from the token.
export const getInstallation = (api: ApiClient) => api.send<Installation>('GET', '/v1/modules')

export const getModuleSettings = (api: ApiClient) => api.send<ModuleSettingsResponse>('GET', '/v1/module-settings')

export const setModuleEnabled = (api: ApiClient, code: string, enabled: boolean) =>
  api.send<ModuleSetting>('PUT', `/v1/modules/${encodeURIComponent(code)}`, { enabled })

export const getInstitution = (api: ApiClient) => api.send<Institution>('GET', '/v1/institution')

export const updateInstitution = (api: ApiClient, body: Institution) =>
  api.send<Institution>('PATCH', '/v1/institution', body)

/** The installation of an answer, or null when it cannot be known: then no optional module shows. */
export async function readInstallation(api: ApiClient): Promise<Installation | null> {
  const result = await getInstallation(api)
  if (!result.ok || !Array.isArray(result.data?.activeModules)) return null
  const { institutionName, activeModules } = result.data
  return { institutionName: typeof institutionName === 'string' ? institutionName : null, activeModules }
}
