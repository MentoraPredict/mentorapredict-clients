import { ArrowDown, ArrowUp } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Badge } from '@/components/atoms/Badge'
import { Card } from '@/components/atoms/Card'
import type { AccessProvider } from '../identity/api'
import { KINDS } from './providers'

type Direction = -1 | 1

interface ProviderListProps {
  providers: AccessProvider[]
  disabled: boolean
  onChange(next: AccessProvider[]): void
}

/** The providers in the order the sign-in offers them. The order changes with buttons (WCAG 2.5.7). */
export function ProviderList({ providers, disabled, onChange }: ProviderListProps) {
  const [announcement, setAnnouncement] = useState('')
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const moved = useRef<{ id: string; direction: Direction } | null>(null)

  // Reordering can drop the focus: it goes back to the button used, or to the other one at an end.
  useEffect(() => {
    if (!moved.current) return
    const { id, direction } = moved.current
    moved.current = null
    const preferred = buttons.current.get(`${id}${direction}`)
    const target = preferred && !preferred.disabled ? preferred : buttons.current.get(`${id}${-direction}`)
    target?.focus()
  }, [providers])

  const move = (index: number, direction: Direction) => {
    const next = [...providers]
    const [item] = next.splice(index, 1)
    next.splice(index + direction, 0, item!)
    moved.current = { id: item!.id, direction }
    setAnnouncement(`${item!.name}: posición ${index + direction + 1} de ${next.length}.`)
    onChange(next)
  }

  return (
    <>
      <ol aria-label="Proveedores de acceso, en el orden en que se ofrecen" className="flex flex-col gap-3">
        {providers.map(({ id, kind, name, enabled, available }, index) => (
          <li key={id}>
            <Card className="flex flex-wrap items-center gap-4 p-4">
              <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-brand-soft font-bold text-brand">
                {index + 1}
              </span>
              <div className="flex min-w-40 flex-1 flex-col items-start gap-1">
                <h2 className="font-semibold break-all">{name}</h2>
                <Badge>{KINDS[kind] ?? kind}</Badge>
                {!available && <p className="text-sm font-semibold text-warning">Todavía no disponible.</p>}
              </div>
              <label className="flex min-h-11 items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  className="size-5 accent-brand"
                  checked={enabled}
                  // An unavailable provider cannot be turned on. One that is on can be turned off.
                  disabled={disabled || (!available && !enabled)}
                  onChange={() => onChange(providers.map((item) => (item.id === id ? { ...item, enabled: !enabled } : item)))}
                />
                Activo<span className="sr-only">: {name}</span>
              </label>
              <div className="flex gap-2">
                {([-1, 1] as const).map((direction) => (
                  <button
                    key={direction}
                    type="button"
                    ref={(node) => {
                      if (node) buttons.current.set(`${id}${direction}`, node)
                    }}
                    className="flex size-11 items-center justify-center rounded-control border border-control bg-sheet hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={`${direction < 0 ? 'Subir' : 'Bajar'} ${name}`}
                    disabled={disabled || index + direction < 0 || index + direction >= providers.length}
                    onClick={() => move(index, direction)}
                  >
                    {direction < 0 ? <ArrowUp className="size-5" aria-hidden="true" /> : <ArrowDown className="size-5" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            </Card>
          </li>
        ))}
      </ol>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </>
  )
}
