# Models, views and server actions

A way to describe **what a screen shows** and **where its data comes from** as data, the way Odoo does with its
models, its views and `call_kw`. The goal is twofold:

1. A module can add a field, a column or a tab to a screen of another module **without editing it**.
2. A screen never knows if its data comes from REST or from **gRPC**. Moving an operation to gRPC is a change in
   the model, not in the screens.

Everything is plain TypeScript and JSON. It lives in `packages/core/src/orm/` (web and mobile share it) and the
web renderers are ordinary components of the atomic design layers.

> Status: first slice, **to review**. The page of a user already draws its data and its tabs from a view. No
> screen calls the server through a model yet (see "What is not done").

## The pieces

| Piece | Where | What it is |
| --- | --- | --- |
| Model | `core/orm/model.ts` | `defineModel`: the name, the key, the fields (type, label, read only…) and, per operation (`search`, `read`, `create`, `write`, `unlink` and named `methods`), where it goes over REST and over gRPC. |
| Transport | `core/orm/transport.ts` | `restTransport`, `grpcTransport`, and `routeTransport` (gRPC where the binding has it and there is a client, REST elsewhere). gRPC statuses become the same `Failure`s that REST gives. |
| Model client | `core/orm/client.ts` | `createModelClient(model, transport)` → `search`, `read`, `create`, `write`, `unlink`, `call`. `create` and `write` drop any value the model does not declare or marks `readonly`. |
| View | `core/orm/views.ts` | `FormView` (areas `intro`, `left`, `right`, `tabs`) and `ListView` (columns, search fields, groups). Every node has an `id`. |
| Extension | `core/orm/views.ts` | `ViewExtension`: `before`, `after`, `replace`, `remove`, `modify`, `append`, `prepend` on an `id`, like the `xpath` of Odoo. A change that points at nothing is skipped and reported, never thrown. |
| Registry | `core/orm/viewRegistry.ts` | `createViewRegistry`: `define`, `extend`, `withdraw(module)`, `form(id)`, `list(id)`, `extensionsOf(id)`, `base(id)`, `subscribe`. Extensions apply by `priority`, then by arrival. |
| Widgets and slots | `web/src/views/registries.ts` | A module registers by name a **field widget** (how one field looks) or a **slot** (a piece of a sheet, such as a table). |
| Renderers | `web/src/components/…` | `FieldWidget` (molecule), `FormFields` and `viewTabs`, `ListView` (organisms), `FormView` (template, on `RecordSheet`). |
| Hooks | `web/src/views/` | `useFormView(id)`, `useListView(id)` (redraw when the registry changes), `useModel(model)`, `GrpcProvider`. |

The views of identity-service are in `core/identity/userViews.ts`: `USER_MODEL`, `identity.user.form` and
`identity.user.list`. In the sheet of a user, the tab "Roles y permisos" holds two widgets (`user.roles`, the table
of roles, and `user.permissions`, one card per role and the denials), so a module can put another widget between
them or replace one.

### Where to see and edit all this in the application

Two options of **Configuración**:

Both options are marked **"Preliminar"** in the menu and say "En desarrollo" on their pages: they work, but they have no server behind them and it is
still to be decided where they belong in the product.

- **Vistas** (`/settings/views`): the list of views. Each one opens a sheet like the form of a view in Odoo: *Nombre de la vista*, *Tipo de vista*,
  *Modelo*, *Secuencia*, *Activo*, *Modo de herencia* (the base view), the modules that change it and the own changes, a notice that the base
  view is not edited, and three tabs:
  - *Estructura* is the whole editor in one place. A simple list of the elements (move, hide, rename, **style**, remove, add a field) and the **XML** are two
    ways to write the same changes, side by side; the button **"Vista previa"** swaps them for the drawing of the view with invented data. Everything is a
    **draft**: any change shows "Guardar" and "Descartar" in front of the breadcrumbs, and nothing reaches the screens until "Guardar", which first checks that
    the XML compiles and that every change points at something that the view has (if not, it shows the mistakes and saves nothing) and then shows a
    comparison of what changes.
  - *Vistas heredadas* says who uses the view, as in Odoo: one row for each module that changes it (an inherited view, with its sequence and number of
    changes; "Propio" is the person's), the other views of the same model, and the changes that did not apply.
  - *Historial* has three versions and no more: the **original** (as the modules left it), the **previous** one (before the last change) and the
    **current** one. A version is compared with the current one in a pop-up and can be gone back to; going back is itself a change.

  "Restablecer vista" deletes the changes of the person (and can be undone from *Historial*).
- **Acciones de servidor** (`/settings/server-actions`): a table with every action. The ones of the system come from the models
  (one for each operation or method that goes over gRPC), so the list is never out of date, and are read only. The ones that a person adds are
  kept in the browser (`core/orm/serverActions.ts`: `createServerActions(models, store)` with `create`, `update`, `remove`, `duplicate`).
  Each one opens a form like the "Server Actions" of Odoo: *Nombre de acción*, *Modelo*, *Acción a realizar* (run Java code), *Origen*, *Activa*, and the
  tabs *Código* (a text editor for **Java** that calls functions of other services; the ones of the system show the Java that makes their gRPC call),
  *Seguridad* (the permission that it needs; for now only kept) and *Ayuda*. "Duplicar" copies any action as an own one. Saving checks the code
  (`core/orm/javaCheck.ts`: strings, comments and brackets closed; the compiler of the service that runs it does the rest) and shows the mistakes with
  their lines. **Nothing runs the code**: the service that would run it, and the `services` and `record` objects that the examples use, are a proposal.
  There is no log of calls and no simulated server in the page.

### Other conventions of this slice

- **Guardar / Descartar** are always in front of the breadcrumbs, at the top (`SaveButtons` molecule, `SaveActions` in the app layer), and only
  appear when there is something to save. A form that lives elsewhere on the page gives its id and the button submits it (`form` attribute).
- **Mi perfil** (user menu) opens the own user in "Usuarios" when the person has that module, and `/profile` otherwise.
- **Metadatos** (the dialog of a record, with debug on) also says which view draws the screen: its name, kind, model, the modules that change
  it and the own changes, with a link to its editor (`ViewMetadata`).

## Editing a view

As in Odoo, the base view is **never edited**. Every edit is a new change (an "inherited view") of the module `custom`, applied after every
other module (priority 1000), so it can be turned off (`active: false`), deleted, or all of them reset.

The changes are written as **XML**, the arch format of Odoo, and not JSON, so that they can be read, and styled, by a person:

```xml
<view id="identity.user.form">
  <change name="Resaltar el correo" active="true">
    <modify target="email" class="bold danger"/>
  </change>
  <change name="Un campo más">
    <append target="left"><field id="custom-surname" name="surname" label="Apellidos" class="muted"/></append>
  </change>
</view>
```

Operations: `before`, `after`, `replace`, `append`, `prepend` (with `field`, `widget`, `tab` or `column` children), `remove` and `modify`.
**Styles** are not free CSS (Tailwind makes its classes at build time, and free CSS would break the layout and the mobile application): `class`
takes names from a fixed vocabulary (`bold italic mono small large muted brand danger warning success`) that `web/src/views/styleClasses.ts`
maps to classes. A mistake in the text is reported in Spanish with its line, all at once, and nothing is applied.

**Versions.** Every change of a view saves a version of its changes in the store (the first change also saves how the view was before); the *Historial*
tab shows three of them. Before the XML is saved, a pop-up compares it with the current one, line by line (red: removed, green: added). The same
pop-up is used in *Historial* before going back to a version, and going back is itself a change, so it can be undone. `core/orm/viewDraft.ts`
(`draftOf`) computes the view with the unsaved XML applied, which is what the structure, the preview and the check of "Guardar" use.

| Piece | Where | What it does |
| --- | --- | --- |
| XML | `core/orm/xml.ts`, `viewXml.ts` | A small XML reader and writer without dependencies; `changesToXml` and `parseChangesXml` (round trip, errors with line numbers). |
| Styles | `core/orm/viewStyles.ts` | The vocabulary of style names and how a set of them is read and written. |
| Diff | `core/orm/textDiff.ts` | `diffLines` for the comparison pop-up. |
| Edits | `core/orm/viewEdit.ts` | `outline`, `hideEdit`, `renameEdit`, `styleEdit`, `removeEdit`, `moveEdit` (remove + insert next to the neighbour), `addFieldEdit`, `missingFields`. |
| Customizations | `core/orm/viewStore.ts` | `createCustomizations(registry, store)`: `add`, `setActive`, `remove`, `reset(view)`, `replaceView(view, edits)`, `versionsOf(view)`, `restore(versionId)`, `clear`. |
| Store | `core/orm/viewStore.ts` | `ViewStore { load, save }` (changes and versions). Today `createStorageViewStore(localStorage)`; the day the server keeps them (proposal: `GetViews`, `SaveView`, `ListViewVersions`, `RestoreView`, as configuration of the institution), another store with the same two functions replaces it, as Odoo keeps views in the database. |
| Registry | `core/orm/viewRegistry.ts` | `replace(module, list)`, `ofModule(module)`; a change with `active: false` is listed but not applied. |

## Simulated server calls

`core/orm/simulated.ts` is a gRPC server in memory, built from the same `ModelDef`s as the screens. Like `call_kw` in Odoo, a call names a model and
a method; the server finds the model, runs the generic operation (`search` with equality filters, `order`, `limit` and `offset`; `read`; `create`
with the required fields checked; `write`; `unlink`) or one of the methods that the model has on the server side (`SimulatedModel.methods`), and
answers or throws a `GrpcError` with a gRPC status (`not_found`, `invalid_argument`, `unimplemented`…), which `grpcTransport` turns into the same
`Failure`s that REST gives. It has a latency, and `reset()` goes back to the seed data (`identity/userSimulated.ts`).

To use a real server, give the application a `UnaryClient` with `GrpcProvider`; nothing else changes.

## Change the view of a user from another module

```ts
import { appViews } from '@/views/ViewsContext'
import { registerSlot } from '@/views/registries'

registerSlot('notes.panel', () => <NotesPanel />)

appViews.extend({
  view: 'identity.user.form',
  module: 'notes',
  ops: [
    { op: 'modify', target: 'surname', attrs: { label: 'Apellidos' } },
    { op: 'remove', target: 'secondName' },
    { op: 'append', target: 'tabs', items: [
      { id: 'notes', type: 'tab', label: 'Notas', children: [{ id: 'notes-body', type: 'widget', widget: 'notes.panel' }] },
    ] },
  ],
})
```

`appViews.withdraw('notes')` takes everything back. Because a view is JSON, the same `extend` call can be fed
from what the server sends (a `GetViews` call), which is how Odoo stores its views in the database.

## Move a call to gRPC

1. Declare the gRPC method in the model (`USER_MODEL.operations.write.grpc`). It is already there for the user.
2. Give the application a client that has one function:

   ```ts
   // The wrapper of Connect-Web (or gRPC-Web). The application does not depend on the library.
   const grpc: UnaryClient = {
     unary: (service, method, request) => transport.unary(lookup(service, method), request),
   }
   <GrpcProvider value={grpc}>…</GrpcProvider>
   ```

3. Every operation whose binding has a `grpc` entry goes by gRPC; the others keep going by REST. The error
   `code` of the client (number or name) is mapped to `Failure`, so the screens do not change.

The services and methods of `USER_MODEL` (`mentorapredict.identity.v1.UserService`: `ListUsers`, `UpdateUser`,
`RevokeSessions`) are a **proposal**: they are what identity-service would have to publish. A browser cannot
speak plain gRPC: it needs gRPC-Web or the Connect protocol behind the gateway. The mobile application can use
the same `UnaryClient` with its own library.

## Rules of the views

- A node `id` is unique inside its view, and it is what extensions point at. A test checks it for the views of
  the users.
- `modify` never changes the `id` or the `type` of a node.
- A field is an input only if the screen says that the person may change it **and** neither the model nor the
  view mark it read only. The server still decides what is accepted.
- The screen keeps what has logic (the avatar, the state, the tables of roles and sessions) and gives each part a
  slot. The view says where it goes.

## What is not done

- `UserDetailPage` still saves through `updateUser`, `useRoleChanges`, etc. They can use `useModel(USER_MODEL)`
  one at a time, with the same requests.
- `ListView` and `FormView` are not used by a screen yet. The list of users has bulk actions, avatars and state
  bubbles that need slots in columns.
- Views are not loaded from the server. There is no `GetViews` route; the registry accepts them already.
- The changes that a person makes to a view, their versions and the server actions that they add live in the browser (`localStorage`): they are not shared with other administrators
  or devices until the server has `GetViews`/`SaveView`. The editor of a view only reaches what the view names; a new tab or a
  new piece (`widget`) still needs a module that registers its code.
- The mobile application has no renderers: it can share the models, the views and the transports.
- The simulated server is not wired to the screens that save (`updateUser`, role changes): no page uses it today.
- Nothing in this slice has been run: no tests, type check or lint.
