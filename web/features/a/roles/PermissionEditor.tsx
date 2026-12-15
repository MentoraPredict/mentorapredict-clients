import { ACTION_LABELS, ACTIONS } from '@mentorapredict/core/identity/permissionTexts'
import {
  ceilingOf,
  groupCatalogue,
  permissionLabel,
  scopeText,
  type ResourceRow,
  type ServiceGroup,
} from '@mentorapredict/core/identity/permissionGroups'
import { useMemo, useState } from 'react'
import { Button } from '@/components/atoms/Button'
import { Input } from '@/components/atoms/Input'

interface EditorProps {
  catalogue: readonly string[]
  selected: ReadonlySet<string>
  onChange: (next: ReadonlySet<string>) => void
  disabled?: boolean
}

/** Lower case and no accents, so that "gestion" finds "Gestión". */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

const codesOf = (row: ResourceRow) => Object.values(row.codes)

/** The widest scopes of the permissions of a resource: a role never goes beyond them. */
function reach(row: ResourceRow) {
  const scopes = Object.values(row.codes).flatMap((code) => ceilingOf(code))
  return scopeText([...new Set(scopes)])
}

/** Ticks or unticks a group of codes at once. */
function withCodes(selected: ReadonlySet<string>, codes: readonly string[], on: boolean): Set<string> {
  const next = new Set(selected)
  for (const code of codes) {
    if (on) next.add(code)
    else next.delete(code)
  }
  return next
}

interface ServiceProps extends Omit<EditorProps, 'catalogue'> {
  /** Every resource of the service, to count what is ticked. */
  group: ServiceGroup
  /** The resources that the search leaves. The buttons of the service act on them. */
  shown: readonly ResourceRow[]
}

/**
 * One service as a matrix: a row for each resource and a column for each action, with a box where the service
 * has that permission. The title of a column ticks that action in every row, and the buttons of the service
 * tick or untick everything it shows.
 */
function ServiceMatrix({ group, shown, selected, onChange, disabled }: ServiceProps) {
  const actions = ACTIONS.filter((action) => shown.some((row) => row.codes[action]))
  const all = group.resources.flatMap(codesOf)
  const count = all.filter((code) => selected.has(code)).length
  const visible = shown.flatMap(codesOf)

  return (
    <details open className="min-w-0 rounded-card border border-line bg-sheet">
      <summary className="flex min-h-12 cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-2 font-semibold">
        {group.label}
        <span className="text-sm font-normal text-ink-soft">
          {count} de {all.length}
        </span>
      </summary>
      <div className="border-t border-line">
        <div className="flex flex-wrap items-center justify-end gap-2 px-4 py-2">
          <Button
            type="button"
            variant="secondary"
            disabled={disabled}
            aria-label={`Marcar todo en ${group.label}`}
            onClick={() => onChange(withCodes(selected, visible, true))}
          >
            Marcar todo
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={disabled}
            aria-label={`Quitar todo en ${group.label}`}
            onClick={() => onChange(withCodes(selected, visible, false))}
          >
            Quitar todo
          </Button>
        </div>
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-max text-left">
            <caption className="sr-only">Permisos de {group.label}</caption>
            <thead>
              <tr className="border-y border-line bg-canvas/60 text-sm">
                <th scope="col" className="px-4 py-2 font-semibold">
                  Recurso
                </th>
                {actions.map((action) => {
                  const codes = shown.flatMap((row) => row.codes[action] ?? [])
                  const ticked = codes.every((code) => selected.has(code))
                  return (
                    <th key={action} scope="col" className="px-1 py-1 text-center font-semibold">
                      <button
                        type="button"
                        disabled={disabled}
                        aria-pressed={ticked}
                        aria-label={`${ACTION_LABELS[action]} en ${group.label}`}
                        onClick={() => onChange(withCodes(selected, codes, !ticked))}
                        className="min-h-11 rounded-control px-2 font-semibold hover:bg-canvas disabled:opacity-60"
                      >
                        {ACTION_LABELS[action]}
                      </button>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => {
                const ceiling = reach(row)
                return (
                  <tr key={row.id} className="border-b border-line last:border-b-0">
                    <th scope="row" className="px-4 py-1 font-normal">
                      <span className="font-semibold">{row.label}</span>
                      {ceiling && <span className="block text-sm text-ink-soft">Alcance máximo: {ceiling}.</span>}
                    </th>
                    {actions.map((action) => {
                      const code = row.codes[action]
                      return (
                        <td key={action} className="px-1 text-center">
                          {code ? (
                            <label className="flex size-11 items-center justify-center">
                              <input
                                type="checkbox"
                                className="size-4 accent-brand"
                                aria-label={permissionLabel(code)}
                                checked={selected.has(code)}
                                onChange={(event) => onChange(withCodes(selected, [code], event.target.checked))}
                                disabled={disabled}
                              />
                            </label>
                          ) : (
                            <>
                              <span className="sr-only">No aplica</span>
                              <span aria-hidden="true" className="text-ink-soft">
                                —
                              </span>
                            </>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </details>
  )
}

/**
 * The permissions of the catalogue, a matrix for each service: resources in the rows, actions in the columns
 * and a box in each cell. A search narrows the rows, and the buttons of a service or of a column tick many
 * boxes at once. The role never goes beyond what the base roles have (the ceiling of each permission).
 */
export function PermissionEditor({ catalogue, selected, onChange, disabled }: EditorProps) {
  const { groups, others } = useMemo(() => groupCatalogue(catalogue), [catalogue])
  const [query, setQuery] = useState('')
  const wanted = plain(query.trim())

  const shown = groups.flatMap((group) => {
    const rows = wanted ? group.resources.filter((row) => plain(`${row.label} ${group.label}`).includes(wanted)) : group.resources
    return rows.length > 0 ? [{ group, rows }] : []
  })
  const shownOthers = wanted ? others.filter((code) => plain(`${code} ${permissionLabel(code)}`).includes(wanted)) : others

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Input
        type="search"
        aria-label="Buscar permiso"
        placeholder="Buscar un recurso o un servicio…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        // Enter in the search box must not send the form of the role.
        onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
        autoComplete="off"
        className="max-w-md"
      />
      {wanted && shown.length === 0 && shownOthers.length === 0 && (
        <p className="text-ink-soft">Ningún permiso coincide con «{query.trim()}».</p>
      )}
      {shown.map(({ group, rows }) => (
        <ServiceMatrix key={group.id} group={group} shown={rows} selected={selected} onChange={onChange} disabled={disabled} />
      ))}
      {shownOthers.length > 0 && (
        <fieldset className="rounded-card border border-line p-4">
          <legend className="px-1 font-semibold">Otros permisos</legend>
          {shownOthers.map((code) => (
            <label key={code} className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                className="size-4 accent-brand"
                checked={selected.has(code)}
                onChange={(event) => onChange(withCodes(selected, [code], event.target.checked))}
                disabled={disabled}
              />
              <span className="font-mono text-sm">{code}</span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  )
}
