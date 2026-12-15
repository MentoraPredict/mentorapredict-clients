/**
 * The models of the application, described once, as the models of Odoo: what a record has (its fields) and
 * where each operation goes. A screen asks a model for its records and does not know if the answer comes
 * from a REST route or from a gRPC call: that is the business of the transport (`transport.ts`).
 */

/** The operations that every model may have, as `search_read`, `read`, `create`, `write` and `unlink` of Odoo. */
export type Operation = 'search' | 'read' | 'create' | 'write' | 'unlink'

/** Where one operation goes over each transport. A binding may declare one of them or both. */
export interface Binding {
  /** `{id}` in the path is replaced by the identifier of the record. */
  rest?: { method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; path: string }
  /** The request message carries `id` when the call is on one record, and the values otherwise. */
  grpc?: { service: string; method: string }
}

export type FieldType = 'char' | 'text' | 'boolean' | 'integer' | 'date' | 'selection' | 'image'

export interface FieldDef {
  type: FieldType
  label: string
  /** Not sent by `create` or `write`, even if a screen offers it. */
  readonly?: boolean
  required?: boolean
  /** For `selection`: the value and the text that the person sees. */
  options?: Readonly<Record<string, string>>
  help?: string
}

export interface ModelDef {
  /** `<service>.<model>`, such as `identity.user`. The views refer to it. */
  name: string
  /** The field that identifies a record. */
  key: string
  fields: Readonly<Record<string, FieldDef>>
  operations: Readonly<Partial<Record<Operation, Binding>>>
  /** Actions on a record that are not CRUD, such as "revoke the sessions of a user". */
  methods?: Readonly<Record<string, Binding>>
  /** The property that holds the records in the answer of `search`, when the service wraps the list. */
  collection?: string
}

export const defineModel = <const M extends ModelDef>(model: M): M => model
