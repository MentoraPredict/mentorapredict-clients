import type { DeliveryStatus, IntegrationKind, IntegrationProvider, IntegrationStatus } from './contract'

export const KIND_NAMES: Record<IntegrationKind, string> = {
  AUTOMATION: 'Automatización',
  AI_MODEL: 'Modelo de IA',
}

export const PROVIDER_NAMES: Record<IntegrationProvider, string> = {
  N8N: 'n8n',
  WEBHOOK: 'Webhook',
  ANTHROPIC: 'Anthropic (Claude)',
  OPENAI: 'OpenAI',
  AZURE_OPENAI: 'Azure OpenAI',
  OLLAMA: 'Ollama (servidor propio)',
}

export const STATUS_NAMES: Record<IntegrationStatus, string> = {
  UNTESTED: 'Sin probar',
  CONNECTED: 'Conectada',
  FAILING: 'Con fallas',
}

export const DELIVERY_NAMES: Record<DeliveryStatus, string> = {
  DELIVERED: 'Entregado',
  RETRYING: 'Reintentando',
  FAILED: 'Falló',
}

/** What a provider needs to be set up. `none` means that the field does not exist for it. */
export interface ProviderRules {
  kind: IntegrationKind
  endpoint: 'required' | 'none'
  model: boolean
  secret: 'required' | 'optional' | 'none'
  /** What the secret is called for this provider. */
  secretLabel: string
  /** An example of the address, to help the person who types it. */
  endpointExample?: string
  modelExample?: string
}

export const PROVIDER_RULES: Record<IntegrationProvider, ProviderRules> = {
  N8N: { kind: 'AUTOMATION', endpoint: 'required', model: false, secret: 'required', secretLabel: 'Clave de la API de n8n', endpointExample: 'https://n8n.su-institucion.edu.ec' },
  WEBHOOK: { kind: 'AUTOMATION', endpoint: 'required', model: false, secret: 'optional', secretLabel: 'Secreto para firmar los envíos', endpointExample: 'https://sistema.su-institucion.edu.ec/recibir' },
  ANTHROPIC: { kind: 'AI_MODEL', endpoint: 'none', model: true, secret: 'required', secretLabel: 'Clave de la API', modelExample: 'claude-sonnet-5-5' },
  OPENAI: { kind: 'AI_MODEL', endpoint: 'none', model: true, secret: 'required', secretLabel: 'Clave de la API', modelExample: 'gpt-5' },
  AZURE_OPENAI: { kind: 'AI_MODEL', endpoint: 'required', model: true, secret: 'required', secretLabel: 'Clave de la API', endpointExample: 'https://su-recurso.openai.azure.com', modelExample: 'nombre-del-despliegue' },
  OLLAMA: { kind: 'AI_MODEL', endpoint: 'required', model: true, secret: 'none', secretLabel: 'Clave', endpointExample: 'http://localhost:11434', modelExample: 'llama3' },
}

/** The providers that a kind offers, in the order of the list. */
export const providersOf = (kind: IntegrationKind): IntegrationProvider[] =>
  (Object.keys(PROVIDER_RULES) as IntegrationProvider[]).filter((provider) => PROVIDER_RULES[provider].kind === kind)

/** Only secure addresses, or the computer itself while developing: the same rule as the downloads of the public page. */
export function isSafeEndpoint(value: string): boolean {
  const text = value.trim()
  if (!URL.canParse(text)) return false
  const { protocol, hostname } = new URL(text)
  return protocol === 'https:' || (protocol === 'http:' && (hostname === 'localhost' || hostname === '127.0.0.1'))
}

const EVENT_NAMES: Record<string, string> = {
  'alert.created': 'Se creó una alerta temprana',
  'attendance.closed': 'Se cerró un pase de lista',
  'announcement.published': 'Se publicó un comunicado',
  'summary.requested': 'Se pidió el resumen de un caso',
  'test.ping': 'Prueba de conexión',
}

export const eventText = (event: string) => EVENT_NAMES[event] ?? event

/** What the last test says, in a sentence for the title of an alert. */
export const testTitle = (ok: boolean) => (ok ? 'La conexión funciona' : 'La conexión falló')
