import { Link } from 'react-router'
import { Badge } from '@/components/atoms/Badge'
import { Card } from '@/components/atoms/Card'
import type { Aula } from './api'

/** One classroom in a list. The whole card is the link, so it works with the keyboard too. */
export function AulaCard({ aula }: { aula: Aula }) {
  return (
    <li>
      <Link
        to={aula.id}
        className="block rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <Card className="flex flex-col gap-2 p-5 transition-colors hover:border-brand">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold">{aula.nombre}</h3>
            <Badge tone={aula.estado === 'ACTIVA' ? 'brand' : 'neutral'}>
              {aula.estado === 'ACTIVA' ? 'Activa' : 'Cerrada'}
            </Badge>
          </div>
          <p className="text-sm text-ink-soft">
            {aula.codigo} · Año lectivo {aula.anioLectivo}
          </p>
          <span className="text-sm font-semibold text-brand">Abrir aula</span>
        </Card>
      </Link>
    </li>
  )
}
