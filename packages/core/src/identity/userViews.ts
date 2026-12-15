import { defineModel, type ModelDef } from '../orm/model'
import type { FormView, ListView, View } from '../orm/views'

/** How the access methods are called, for the screens and for the field `method` of a user. */
export const ACCESS_KIND_TEXTS: Readonly<Record<string, string>> = {
  LOCAL: 'Cuenta local',
  KEYCLOAK: 'Keycloak',
  OIDC: 'OpenID Connect',
  SAML: 'SAML',
  ACTIVE_DIRECTORY: 'Active Directory',
}

const SERVICE = 'mentorapredict.identity.v1.UserService'

/**
 * A user of the institution. Over REST it is what identity-service has today (and the proposals that are
 * marked in `contract.ts`). The gRPC names are a PROPOSAL: they are the contract that the service would have
 * to publish for the web and the mobile application to move to gRPC without changing a screen.
 */
export const USER_MODEL = defineModel({
  name: 'identity.user',
  key: 'userId',
  collection: 'users',
  fields: {
    userId: { type: 'char', label: 'Identificador', readonly: true },
    username: { type: 'char', label: 'Usuario', readonly: true },
    name: { type: 'char', label: 'Nombre completo', readonly: true },
    firstName: { type: 'char', label: 'Nombre', required: true },
    secondName: { type: 'char', label: 'Segundo nombre' },
    surname: { type: 'char', label: 'Apellido', required: true },
    picture: { type: 'image', label: 'Foto' },
    email: { type: 'char', label: 'Correo', readonly: true },
    method: { type: 'selection', label: 'Forma de ingreso', readonly: true, options: ACCESS_KIND_TEXTS },
    active: { type: 'boolean', label: 'Activo', readonly: true },
  },
  operations: {
    search: { rest: { method: 'GET', path: '/v1/users' }, grpc: { service: SERVICE, method: 'ListUsers' } },
    write: { rest: { method: 'PATCH', path: '/v1/users/{id}' }, grpc: { service: SERVICE, method: 'UpdateUser' } },
  },
  methods: {
    revokeSessions: {
      rest: { method: 'POST', path: '/v1/users/{id}/session-revocations' },
      grpc: { service: SERVICE, method: 'RevokeSessions' },
    },
  },
})

/**
 * The sheet of a user: the data in two columns and the parts of the record in tabs. The code of the screen
 * keeps what has logic (the avatar, the state, the tables); this says what goes where, so that a module can
 * add a field or a tab with a `ViewExtension` without touching the screen.
 */
export const USER_FORM_VIEW: FormView = {
  id: 'identity.user.form',
  type: 'form',
  model: USER_MODEL.name,
  title: 'Usuario',
  lead: 'Los datos de una cuenta de la institución.',
  areas: {
    intro: [],
    left: [
      { id: 'firstName', type: 'field', name: 'firstName' },
      { id: 'secondName', type: 'field', name: 'secondName' },
      { id: 'surname', type: 'field', name: 'surname' },
    ],
    right: [
      { id: 'username', type: 'field', name: 'username', widget: 'mono' },
      { id: 'email', type: 'field', name: 'email', empty: 'Sin correo' },
      { id: 'method', type: 'field', name: 'method' },
    ],
    tabs: [
      {
        id: 'roles',
        type: 'tab',
        label: 'Roles y permisos',
        children: [
          { id: 'roles-table', type: 'widget', widget: 'user.roles' },
          { id: 'permissions-blocks', type: 'widget', widget: 'user.permissions' },
        ],
      },
      { id: 'sessions', type: 'tab', label: 'Sesiones', children: [{ id: 'sessions-panel', type: 'widget', widget: 'user.sessions' }] },
    ],
  },
}

export const USER_LIST_VIEW: ListView = {
  id: 'identity.user.list',
  type: 'list',
  model: USER_MODEL.name,
  title: 'Usuarios',
  lead: 'Las cuentas de la institución.',
  columns: [
    { id: 'name', field: 'name', sortable: true },
    { id: 'username', field: 'username', sortable: true },
    { id: 'email', field: 'email', sortable: true },
    { id: 'method', field: 'method', sortable: true },
  ],
  searchFields: ['name', 'username', 'email'],
  groupBy: ['method'],
  rowLink: '/users/{id}',
}

/** The models that identity-service gives, for the registry of the application. */
export const identityModels: readonly ModelDef[] = [USER_MODEL]

/** The views that identity-service gives, for the registry of the application. */
export const identityViews: readonly View[] = [USER_FORM_VIEW, USER_LIST_VIEW]
