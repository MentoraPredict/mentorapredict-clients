import type { ModelDef } from '@mentorapredict/core/orm/model'
import {
  addFieldEdit,
  hideEdit,
  missingFields,
  moveEdit,
  outline,
  removeEdit,
  renameEdit,
  styleEdit,
  type Edit,
  type OutlineKind,
  type OutlineRow,
} from '@mentorapredict/core/orm/viewEdit'
import type { View } from '@mentorapredict/core/orm/views'
import { ArrowDown, ArrowUp, Eye, EyeOff, Paintbrush, Pencil, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { IconButton } from '@/components/atoms/IconButton'
import { Input } from '@/components/atoms/Input'
import { SelectField } from '@/components/molecules/SelectField'
import { ViewStyleForm } from './ViewStyleForm'

const KIND_TEXTS: Readonly<Record<OutlineKind, string>> = { field: 'Campo', widget: 'Pieza', tab: 'Pestaña', column: 'Columna' }
const AREA_TEXTS: Readonly<Record<string, string>> = {
  intro: 'Encabezado',
  left: 'Columna izquierda',
  right: 'Columna derecha',
  tabs: 'Pestañas',
  columns: 'Columnas',
}

interface OutlineProps {
  /** The view as it would be drawn with the changes of the draft applied. */
  view: View
  fields: ModelDef['fields']
  /** Receives each change that the person asks for. The outline saves nothing: the editor keeps them as a draft. */
  onEdit: (edit: Edit) => void
}

/**
 * The elements of a view in a simple list, with what can be done to each: move it, hide it, rename it, style it,
 * remove it. It is the easy way to write the changes: each action adds a change to the draft of the editor
 * (see `viewEdit.ts`), which shows it as XML and keeps it until the person saves or discards it.
 */
export function ViewOutline({ view, fields, onEdit }: OutlineProps) {
  const rows = outline(view, (name) => fields[name]?.label ?? name)
  const [renaming, setRenaming] = useState<{ id: string; value: string } | null>(null)
  // Only one element is edited at a time: renaming or styling.
  const [styling, setStyling] = useState<string | null>(null)
  const renameInput = useRef<HTMLInputElement>(null)
  const renamingId = renaming?.id
  // The field to rename takes the focus when it opens.
  useEffect(() => {
    if (renamingId) renameInput.current?.focus()
  }, [renamingId])
  const [field, setField] = useState('')
  const [where, setWhere] = useState('left')
  const missing = missingFields(view, fields)

  const apply = (edit: Edit | undefined) => {
    if (edit) onEdit(edit)
  }

  const rename = (event: FormEvent, row: OutlineRow) => {
    event.preventDefault()
    const label = renaming?.value.trim() ?? ''
    if (label && label !== row.label) apply(renameEdit(view.id, row, label))
    setRenaming(null)
  }

  const containers =
    view.type === 'form'
      ? [
          { value: 'left', label: AREA_TEXTS.left ?? 'left' },
          { value: 'right', label: AREA_TEXTS.right ?? 'right' },
          ...rows.filter((row) => row.kind === 'tab').map((row) => ({ value: row.id, label: `Pestaña «${row.label}»` })),
        ]
      : []

  const add = (event: FormEvent) => {
    event.preventDefault()
    const chosen = missing.find((candidate) => candidate.name === field)
    if (!chosen) return
    apply(addFieldEdit(view, view.type === 'form' ? where : 'columns', chosen.name, chosen.label))
    setField('')
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="max-w-full overflow-x-auto rounded-card border border-line">
        <table className="w-full min-w-max text-left">
          <caption className="sr-only">Elementos de la vista</caption>
          <thead>
            <tr className="border-b border-line bg-canvas/60 text-sm">
              <th scope="col" className="px-4 py-2 font-semibold">
                Elemento
              </th>
              <th scope="col" className="px-4 py-2 font-semibold">
                Estado
              </th>
              <th scope="col" className="px-4 py-2 font-semibold">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-line last:border-b-0">
                <th scope="row" className="py-2 pr-4 font-normal" style={{ paddingLeft: `${1 + row.depth * 1.5}rem` }}>
                  {styling === row.id ? (
                    <ViewStyleForm
                      label={row.label}
                      value={row.style}
                      onApply={(style) => {
                        apply(styleEdit(view.id, row, style))
                        setStyling(null)
                      }}
                      onCancel={() => setStyling(null)}
                    />
                  ) : renaming?.id === row.id ? (
                    <form onSubmit={(event) => rename(event, row)} className="flex flex-wrap items-center gap-2">
                      <Input
                        ref={renameInput}
                        aria-label={`Nuevo nombre de «${row.label}»`}
                        value={renaming.value}
                        onChange={(event) => setRenaming({ id: row.id, value: event.target.value })}
                        autoComplete="off"
                        className="max-w-64"
                      />
                      <Button type="submit">Aplicar</Button>
                      <Button type="button" variant="secondary" onClick={() => setRenaming(null)}>
                        Cancelar
                      </Button>
                    </form>
                  ) : (
                    <>
                      <span className={`font-semibold ${row.invisible ? 'text-ink-soft line-through' : ''}`}>{row.label}</span>
                      <code className="block text-sm text-ink-soft">{row.id}</code>
                      <span className="block text-sm text-ink-soft">
                        {KIND_TEXTS[row.kind]} · {AREA_TEXTS[row.area] ?? row.area}
                      </span>
                    </>
                  )}
                </th>
                <td className="px-4 py-2">
                  <div className="flex flex-wrap gap-1">
                    {row.invisible ? <Badge>Oculto</Badge> : <Badge tone="brand">Visible</Badge>}
                    {row.style && <Badge>{row.style}</Badge>}
                  </div>
                </td>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-1">
                    <IconButton label={`Subir «${row.label}»`} disabled={row.index === 0} onClick={() => apply(moveEdit(view, rows, row.id, -1))}>
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </IconButton>
                    <IconButton label={`Bajar «${row.label}»`} disabled={row.index === row.count - 1} onClick={() => apply(moveEdit(view, rows, row.id, 1))}>
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      label={`${row.invisible ? 'Mostrar' : 'Ocultar'} «${row.label}»`}
                      onClick={() => apply(hideEdit(view.id, row, !row.invisible))}
                    >
                      {row.invisible ? <Eye className="size-4" aria-hidden="true" /> : <EyeOff className="size-4" aria-hidden="true" />}
                    </IconButton>
                    {row.kind !== 'widget' && (
                      <IconButton
                        label={`Renombrar «${row.label}»`}
                        onClick={() => {
                          setStyling(null)
                          setRenaming({ id: row.id, value: row.label })
                        }}
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </IconButton>
                    )}
                    {row.kind !== 'tab' && (
                      <IconButton
                        label={`Estilo de «${row.label}»`}
                        onClick={() => {
                          setRenaming(null)
                          setStyling(row.id)
                        }}
                      >
                        <Paintbrush className="size-4" aria-hidden="true" />
                      </IconButton>
                    )}
                    <IconButton tone="danger" label={`Quitar «${row.label}»`} onClick={() => apply(removeEdit(view.id, row))}>
                      <Trash2 className="size-4" aria-hidden="true" />
                    </IconButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {missing.length === 0 ? (
        <p className="text-ink-soft">La vista ya muestra todos los campos del modelo.</p>
      ) : (
        <form onSubmit={add} className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-64">
            <SelectField label="Campo a agregar" value={field} onChange={(event) => setField(event.target.value)}>
              <option value="">Elija un campo</option>
              {missing.map((candidate) => (
                <option key={candidate.name} value={candidate.name}>
                  {candidate.label}
                </option>
              ))}
            </SelectField>
          </div>
          {view.type === 'form' && (
            <div className="w-full sm:w-64">
              <SelectField label="Dónde" value={where} onChange={(event) => setWhere(event.target.value)}>
                {containers.map((container) => (
                  <option key={container.value} value={container.value}>
                    {container.label}
                  </option>
                ))}
              </SelectField>
            </div>
          )}
          <Button type="submit" variant="secondary" disabled={!field}>
            Agregar campo
          </Button>
        </form>
      )}
    </div>
  )
}
