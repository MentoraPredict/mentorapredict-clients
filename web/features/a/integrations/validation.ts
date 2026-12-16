import type { IntegrationProvider } from '@mentorapredict/core/integrations/api'
import { isSafeEndpoint, PROVIDER_RULES } from '@mentorapredict/core/integrations/texts'

/** What the person types in a connection. A field that the provider does not use stays empty. */
export interface Draft {
  name: string
  endpoint: string
  model: string
  secret: string
}

export interface Problems {
  name?: string
  endpoint?: string
  model?: string
}

/** The same rules that the service applies, so that the person is told before sending. */
export function problemsOf(provider: IntegrationProvider, draft: Draft): Problems {
  const rules = PROVIDER_RULES[provider]
  const problems: Problems = {}
  if (!draft.name.trim()) problems.name = 'Escriba el nombre de la conexión.'
  if (rules.endpoint === 'required') {
    if (!draft.endpoint.trim()) problems.endpoint = 'Escriba la dirección.'
    else if (!isSafeEndpoint(draft.endpoint)) problems.endpoint = 'La dirección debe empezar con https:// (o http://localhost).'
  }
  if (rules.model && !draft.model.trim()) problems.model = 'Escriba el nombre del modelo.'
  return problems
}
