import type { PermissionEffect } from '@mentorapredict/core/identity/api'
import { PERMISSIONS, type Scope } from '@mentorapredict/core/identity/permissionCatalogue'
import { ceilingOf, permissionLabel } from '@mentorapredict/core/identity/permissionGroups'
import { SCOPE_LABELS } from '@mentorapredict/core/identity/permissionTexts'
import { Button } from '@/components/atoms/Button'
import { SelectField } from '@/components/molecules/SelectField'

const sorted = [...PERMISSIONS].sort((a, b) => permissionLabel(a.code).localeCompare(permissionLabel(b.code), 'es'))

/** What the person is putting together, kept by the screen so that it survives the confirmation. */
export interface PermissionDraft {
  effect: PermissionEffect
  permission: string
  scopes: Scope[]
}

function ScopeChoices({ draft, onDraft }: { draft: PermissionDraft; onDraft: (next: PermissionDraft) => void }) {
  const ceiling = draft.permission ? ceilingOf(draft.permission) : []
  if (ceiling.length === 0) return null
  const choose = (scope: Scope, chosen: boolean) =>
    onDraft({ ...draft, scopes: chosen ? [...draft.scopes, scope] : draft.scopes.filter((item) => item !== scope) })
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-sm font-semibold">Alcance</legend>
      {ceiling.map((scope) => (
        <label key={scope} className="flex min-h-9 items-center gap-2">
          <input type="checkbox" className="size-4 accent-brand" checked={draft.scopes.includes(scope)} onChange={(event) => choose(scope, event.target.checked)} />
          {SCOPE_LABELS[scope]}
        </label>
      ))}
      {draft.effect === 'denials' && <p className="text-sm text-ink-soft">Sin marcar ninguno se deniegan todos.</p>}
    </fieldset>
  )
}

/** Gives or denies one permission. */
export function PermissionForm({
  draft,
  onDraft,
  own,
  sending,
  onSubmit,
}: {
  draft: PermissionDraft
  onDraft: (next: PermissionDraft) => void
  /** The person is looking at their own account. */
  own: boolean
  sending: boolean
  onSubmit: () => void
}) {
  const { effect, permission, scopes } = draft
  const choices = sorted.filter((item) => effect === 'denials' || item.custom)
  const ownDenial = own && effect === 'denials'
  // A grant names at least one scope; a denial without any takes all of them.
  const ready = permission !== '' && !ownDenial && (effect === 'denials' || scopes.length > 0)

  return (
    <fieldset className="flex flex-col items-start gap-3 rounded-card border border-line p-4">
      <legend className="px-1 font-semibold">Dar o denegar un permiso</legend>
      <div className="grid w-full gap-3 sm:grid-cols-2">
        <SelectField
          label="Qué hacer"
          value={effect}
          onChange={(event) => onDraft({ effect: event.target.value as PermissionEffect, permission: '', scopes: [] })}
        >
          <option value="grants">Dar un permiso directo</option>
          <option value="denials">Denegar un permiso</option>
        </SelectField>
        <SelectField label="Permiso" value={permission} onChange={(event) => onDraft({ effect, permission: event.target.value, scopes: [] })}>
          <option value="">Elija un permiso</option>
          {choices.map((item) => (
            <option key={item.code} value={item.code}>
              {permissionLabel(item.code)}
            </option>
          ))}
        </SelectField>
      </div>
      {ownDenial && <p className="text-sm font-semibold text-danger">No puede denegarse permisos a sí mismo.</p>}
      {!ownDenial && <ScopeChoices draft={draft} onDraft={onDraft} />}
      <Button type="button" busy={sending} disabled={!ready} onClick={onSubmit}>
        {effect === 'grants' ? 'Dar el permiso' : 'Denegar el permiso'}
      </Button>
    </fieldset>
  )
}
