import type { DeliveryStatus, Integration, IntegrationStatus } from '@mentorapredict/core/integrations/api'
import { DELIVERY_NAMES, STATUS_NAMES } from '@mentorapredict/core/integrations/texts'
import type { Failure } from '@/api/client'
import { Badge } from '@/components/atoms/Badge'

export const INTEGRATIONS_PATH = '/integrations'
export const integrationPath = (id: string) => `${INTEGRATIONS_PATH}/${encodeURIComponent(id)}`

const STATUS_TONES = { CONNECTED: 'success', FAILING: 'danger', UNTESTED: 'neutral' } as const
const DELIVERY_TONES = { DELIVERED: 'success', RETRYING: 'warning', FAILED: 'danger' } as const

export function StatusBadge({ status }: { status: IntegrationStatus }) {
  return <Badge tone={STATUS_TONES[status]}>{STATUS_NAMES[status]}</Badge>
}

export function DeliveryBadge({ status }: { status: DeliveryStatus }) {
  return <Badge tone={DELIVERY_TONES[status]}>{DELIVERY_NAMES[status]}</Badge>
}

export function EnabledBadge({ enabled }: { enabled: boolean }) {
  return <Badge tone={enabled ? 'brand' : 'neutral'}>{enabled ? 'Activa' : 'Apagada'}</Badge>
}

/** Where a connection points: its address, its model or both. */
export function destinationOf(item: Integration) {
  return [item.model, item.endpoint].filter(Boolean).join(' · ') || 'Lo define el proveedor'
}

/** What a screen tells about a call that failed: the usual text, and a clearer one for a name that is taken. */
export interface Failed {
  failure: Failure
  title?: string
  body?: string
}

export const failedOf = (failure: Failure): Failed =>
  failure === 'conflict' ? { failure, title: 'Ya hay una conexión con ese nombre', body: 'Elija otro nombre para distinguirlas.' } : { failure }

export const NOTICE =
  'Esta pantalla ya funciona, pero todavía no hay un servicio de integraciones detrás: muestra datos inventados y no envía nada a n8n ni a ningún modelo. Las claves, cuando exista el servicio, las guardará él y nunca se mostrarán de nuevo.'
