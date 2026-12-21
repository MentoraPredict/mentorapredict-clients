import type { Integration, IntegrationChange } from '@mentorapredict/core/integrations/api'
import { PROVIDER_RULES } from '@mentorapredict/core/integrations/texts'
import type { Draft } from './validation'

/** The fields of a connection as the form holds them. The key is never read back, so it starts empty. */
export const draftOf = (item: Integration): Draft => ({ name: item.name, endpoint: item.endpoint ?? '', model: item.model ?? '', secret: '' })

export function isDirty(item: Integration, draft: Draft): boolean {
  const saved = draftOf(item)
  return (
    draft.name.trim() !== saved.name ||
    draft.endpoint.trim() !== saved.endpoint ||
    draft.model.trim() !== saved.model ||
    draft.secret !== ''
  )
}

/** Only what the person changed, and only what the provider lets them change. */
export function changeOf(item: Integration, draft: Draft): IntegrationChange {
  const rules = PROVIDER_RULES[item.provider]
  const saved = draftOf(item)
  const name = draft.name.trim()
  const endpoint = draft.endpoint.trim()
  const model = draft.model.trim()
  return {
    ...(name !== item.name && { name }),
    ...(rules.endpoint === 'required' && endpoint !== saved.endpoint && { endpoint }),
    ...(rules.model && model !== saved.model && { model }),
    ...(rules.secret !== 'none' && draft.secret !== '' && { secret: draft.secret }),
  }
}
