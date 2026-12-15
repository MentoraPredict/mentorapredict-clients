/*
 * PROPOSAL. integration-service does not exist yet, so this contract is the one that the screens need, written
 * so that the service can adopt it or be changed to what it decides. It lives only in this repository and in
 * the simulated server (`demo.ts`). The routes:
 *
 *   GET    /v1/integrations?kind=            the connections of the institution
 *   POST   /v1/integrations                  creates one (the secret may come in the request)
 *   GET    /v1/integrations/{id}
 *   PATCH  /v1/integrations/{id}             changes the name, the address, the model, the state or the secret
 *   POST   /v1/integrations/{id}/tests       tries the connection; it changes nothing but `lastTest` and `status`
 *   GET    /v1/integration-deliveries        what was sent through them, the most recent first
 *
 * The browser never talks to n8n or to a model provider: it talks to this service, which keeps the secrets.
 * A secret goes in and never comes out: the answers only say whether one is stored (`secretSet`).
 */

/** What a connection is for: to automate with another system, or to ask a language model. */
export type IntegrationKind = 'AUTOMATION' | 'AI_MODEL'

export type IntegrationProvider = 'N8N' | 'WEBHOOK' | 'ANTHROPIC' | 'OPENAI' | 'AZURE_OPENAI' | 'OLLAMA'

/** `UNTESTED` until the first test; then what the last test said. */
export type IntegrationStatus = 'UNTESTED' | 'CONNECTED' | 'FAILING'

export interface IntegrationTest {
  testedAt: string
  ok: boolean
  /** How long the other side took to answer. */
  latencyMs?: number
  /** What happened, in words that a person can act on. */
  message: string
}

export interface Integration {
  id: string
  kind: IntegrationKind
  provider: IntegrationProvider
  /** How the institution calls it. Unique in the institution. */
  name: string
  /** The address of the other system: n8n, a webhook, a model server of the institution. The hosted providers have their own. */
  endpoint?: string
  /** The model (or the deployment, in Azure) that is asked. Only for the kind `AI_MODEL`. */
  model?: string
  /** A connection that is off sends nothing. */
  enabled: boolean
  /** A secret (API key, signing secret) is stored. Its value is never returned. */
  secretSet: boolean
  status: IntegrationStatus
  lastTest?: IntegrationTest
  createdAt: string
  updatedAt: string
}

export interface IntegrationRequest {
  kind: IntegrationKind
  provider: IntegrationProvider
  name: string
  endpoint?: string
  model?: string
  /** Write-only. */
  secret?: string
}

export interface IntegrationChange {
  name?: string
  endpoint?: string
  model?: string
  enabled?: boolean
  /** Write-only: a new value replaces the stored one; there is no way to read it back. */
  secret?: string
}

export interface IntegrationList {
  items: Integration[]
}

export type DeliveryStatus = 'DELIVERED' | 'RETRYING' | 'FAILED'

/** One thing that the platform sent through a connection: an event to n8n, or a request to a model. */
export interface Delivery {
  id: string
  integrationId: string
  /** What triggered it, such as `alert.created`. */
  event: string
  status: DeliveryStatus
  attempts: number
  occurredAt: string
  durationMs?: number
  /** Why it failed. Never carries personal data. */
  error?: string
}

export interface DeliveryPage {
  items: Delivery[]
  nextCursor?: string
}

export interface DeliveryFilter {
  integrationId?: string
  status?: DeliveryStatus
}
