# Web application

React 19, Vite, TypeScript and Tailwind CSS. It signs in through identity-service, with Keycloak or with a local account.
See `.env.example` in the root for the settings and `docs/infrastructure.md` for the local setup.

## Run it locally

The web signs in through `identity-service`, so it needs the service running, and Keycloak for the
accounts of Keycloak. You need Docker, Node 24 (`.nvmrc`) and a clone of `mentorapredict-services`
with its `.env`, including the secret of the client `identity-service` (see its README).

```powershell
# 1. Services (in mentorapredict-services). Wait until they are "healthy": the first start takes minutes.
docker compose --profile keycloak up -d --build
docker compose --profile keycloak ps

# 2. Settings of the web (in this repository). Git ignores .env.local.
Copy-Item .env.example .env.local
pnpm install

# 3. The web, on http://localhost:5173 (the address identity-service returns to).
pnpm --filter @mentorapredict/web dev
```

To try the application, sign in with the user `adminmentorapredict` and the password of
`IDN_FIRST_ADMINISTRATOR_PASSWORD` in the `.env` of `mentorapredict-services`; the first sign-in asks
to change it. With Keycloak only somebody whose account identity-service created (`POST /v1/accounts`)
can sign in: existing in Keycloak is not enough. Without `identity-service` there is no way to sign in: the screen says that the methods could
not be read and offers to ask again.

To stop Keycloak: `docker compose --profile keycloak stop keycloak keycloak-postgres` in
`mentorapredict-services`. Other commands:

```bash
pnpm --filter @mentorapredict/web test
pnpm check            # from the root: lint, typecheck, test and build
```

## How it connects to the back end

The web talks only to services, never to Keycloak, Active Directory or a database:

| Service | For what | Status |
| --- | --- | --- |
| **`identity-service`** (REST, through the facade of module A) | Sign-in and sessions, and the operations on accounts, roles and access providers. It is the only issuer of the tokens. | See [Screens of identity](#screens-of-identity) |
| **`classroom-service`** (REST, module C) | Classrooms, their students and their closing. | See [Screens of module C](#screens-of-module-c) |

With Keycloak the browser opens `GET /v1/redirect-sign-ins` with a PKCE challenge, comes back to
`/callback` with a one-time code and exchanges it at `POST /v1/redirect-sign-ins/sessions` (MPC-658).
A local account uses `POST /v1/sessions`. Both receive the same session. The sign-in screen asks
which methods are active. After signing in, a call to the API carries the access token as a bearer
token, and the server decides what is allowed.

## Sign-in screen

The screen shows what the platform is beside the way in; a small screen keeps only the way in. It links to
`/emergency`, the access for when every other method fails: a local account with a second factor, whose session lasts
five minutes, is not renewed and is not resumed after a reload. The same page activates that account the first time.

Only the active methods of the institution appear, in the order of the server
(`GET /v1/login-methods`, MPC-658). With more than one, the screen shows a button for each and the
person chooses; a method with a password then shows its form, with a way back to the choice. The decision to draw our own form is
screen option B of ADR-0038 (proposed).

| Method | What the screen shows | Works today |
| --- | --- | --- |
| Only Keycloak | The button «Iniciar sesión» | Yes |
| Keycloak among others | A button that redirects | Yes |
| Google, Microsoft, other OIDC or SAML | A button that redirects | No: identity-service cannot start it (MPC-612) |
| Local accounts | User name and password form; temporary passwords must be changed on first sign-in | Uses identity-service (MPC-657) |
| Active Directory | User name and password form | Not available yet (MPC-283) |

The installation serves one institution, so the request names none and the build has no setting for
it. `identity-service` offers the route without a token (MPC-660). While the service cannot be
reached, the screen says that the methods could not be read and offers to ask again.

The service only returns the kinds of its `IDN_ACCESS_PROVIDERS_AVAILABLE` setting (`KEYCLOAK` by
default), even when an administrator has enabled others. Local accounts use the kind `LOCAL` (MPC-657).

To see the screen with invented methods, only with the development server:
<http://localhost:5173/?metodos=keycloak,google,microsoft,local,ad>. Remove names to see each
combination. Nothing is sent: every user name and password is rejected.

Rules for the password: it goes in the body of a request over HTTPS, never in the address; it is not
kept in the browser; the field is emptied after each attempt; a rejection never says why.

## Screens of identity

| Screen | Path | Task | Server contract (services `dev`) |
| --- | --- | --- | --- |
| Users (table, search, filters, groups, multi-select) | `/users` | MPC-597 | `GET /v1/users` (**proposal**: it lists; today it only finds by `username`, so without the list the screen offers that search). Uses `DataTable`, `SearchBar` and `tableQuery`. The whole row is the link (one stretched link in the first cell, `rowHref`). Every list has the same layout: the search bar and the "?" in front of the breadcrumbs (the title is the last breadcrumb, so it is only an `h1` for screen readers), the button to create under the breadcrumbs, and the table with its pager. A cell has one line: no second line under the name (the user name is still searchable). A table inside a screen (the roles of a user) is `dense`. Checkboxes open a bar with "Asignar rol", "Revocar sesiones" (one call per person, with progress and a retry of the ones that failed) and "Exportar" (CSV, no server) |
| New user: local account, invitation or administrative account (without a person) | `/users/new?type=local\|email\|admin` | MPC-597, MPC-673 | `POST /v1/local-accounts`, `POST /v1/accounts`, `POST /v1/administrative-accounts` |
| Access methods (an option of "Configuración"): a table like the others (name, type and state in bubbles, position); the whole row opens the page of the method, which every type shares: it is one full-width sheet (type, state, position) where the method is turned on or off and moved, with "Guardar" only when there is something to save. "Nuevo método" opens the same page empty, to choose the name and the type; it is created turned off and at the end | `/settings/access-methods`, `…/:providerId`, `…/new` | MPC-600, MPC-610 | `GET`, `POST`, `PUT /v1/access-providers` |
| Roles (an option of "Configuración"): one table with the base and the custom ones; one role on the base sheet (name and type, permissions in a tab, "Duplicar" in the actions; adding or removing permissions and deleting wait for routes of identity-service); new role on the same sheet, which "Duplicar" fills in | `/settings/roles`, `/settings/roles/:roleId`, `/settings/roles/new` | MPC-598 | `/v1/permissions`, `/v1/roles` (the base roles come from the catalogue v2 copied in `packages/core`) |
| Permissions (an option of "Configuración"): the catalogue v2 in one table (service, resource and what can be done with it), with no role in it. It needs no server | `/settings/permissions` | MPC-598 | None: the catalogue is copied in `packages/core`. The permissions of the roles of one person, one card per role, are under the roles table in the tab "Roles y permisos" of the user |
| One user: data and two tabs, "Roles y permisos" (the roles table with "Nuevo" rows and a "Guardar" that appears when there is something to save; under it one card per role with what it allows, and the direct permissions and denials of the person, sent at once and confirmed when they take access away) and "Sesiones"; history below it (beside it only from 2200 px wide) | `/users/:userId` | MPC-611, MPC-601, MPC-147 | `GET /v1/users` (**proposal**), `/v1/users/{userId}/roles`, `/v1/users/{userId}/session-revocations`, `/v1/users/{userId}/permissions` with `grants` and `denials`. If the list is not available, the page manages the account by its identifier |
| Connection with Keycloak: one for the institution, shown as a tab of every Keycloak method (`ProviderExtension`; a new type, such as OIDC, only adds its own tabs). There is no option in the side bar | `/settings/access-methods/:providerId` | MPC-674 | `/v1/keycloak-configuration` and `/test` |
| History and notes | `/settings/access-methods/:providerId` and `/users/:userId` | MPC-676 | `/v1/keycloak-configuration/history`, `/v1/users/{userId}/history`. `/v1/access-providers/{providerId}/history` is a **proposal**: identity-service keeps no history of the methods, and the panel says so |
| Link with an account of Keycloak (button of the user, in a dialog) | `/users/:userId` | MPC-675 | `/v1/keycloak-accounts`, `/v1/users/{userId}/keycloak-account` |
| My permissions, in the profile | `/profile` | MPC-721 | `GET /v1/me/permissions` |
| Views (an option of "Configuración"): the list of the views of the screens (kind, model, modules that changed it, changes of the person, changes that did not apply); each one opens an editor on the base sheet with four tabs: **Estructura** (move, hide, rename, remove an element, add a field of the model), **Cambios** (the changes in the order they apply, turn off or delete the ones of the person, see the ones of modules), **Código** (the changes as JSON, checked before they are applied) and **Vista previa** (invented data). The base view is never edited: every change is kept apart, as an inherited view of Odoo, and "Restablecer vista" removes them | `/settings/views`, `/settings/views/:viewId` | — | None yet: the changes are kept in the browser (`localStorage`) until the server has `GetViews`/`SaveView` (`docs/views-and-calls.md`) |
| Server actions (an option of "Configuración", marked "Preliminar"): a table of the actions that the system uses (one for each gRPC method that the models declare, read from the models) and the ones that a person adds (kept in the browser); each opens an Odoo-style form with the model, the action to do and the tabs Código (a **Java** editor, checked on save; nothing runs it yet), Seguridad and Ayuda | `/settings/server-actions` | — | None: the code is only kept. The service that would run it does not exist |
| Support access (an option of "Configuración") | `/settings/support` | MPC-602 | **None yet**: preview, institution side only |
| Change email | `/profile/email` | MPC-603 | **None yet**: preview with disabled controls |

The roles in the access token control which screens are visible. Authorization is enforced by the service.

The types in `packages/core/src/identity/contract.ts` are **temporary and written by hand** from the
contract. `scripts/generate-api.mjs` is meant to replace them with generated types; it downloads
`openapi-typescript` with `pnpm dlx` and has not been run successfully yet.

To call a real service, start it in `mentorapredict-services`
(`docker compose up -d --build identity-service`, port 8081). The development server forwards
`/api` to it, because the service does not allow other origins. `vite preview` forwards it too. A
build served from any other name needs `VITE_API_BASE_URL` with the HTTPS address of the API.

The service serves one installation, and its tokens grant the roles it keeps for that installation.

## Screens of module C

| Screen | Path | Task | Server contract |
| --- | --- | --- | --- |
| Classrooms | `/classrooms` | MPC-421, MPC-425 | `GET`, `POST /v1/aulas` |
| Classroom | `/classrooms/{aulaId}` | MPC-421, MPC-425 | `GET /v1/aulas/{aulaId}`, `POST /v1/aulas/{aulaId}/cierre` |
| Members | `/classrooms/{aulaId}` | MPC-421, MPC-425 | `GET`, `POST /v1/aulas/{aulaId}/miembros`, `DELETE /v1/aulas/{aulaId}/miembros/{estudianteId}` |
| Announcements | `/classrooms/{aulaId}` | MPC-425 | `GET`, `POST /v1/aulas/{aulaId}/anuncios` |
| Attendance (teacher) | `/attendance` | MPC-426 | `GET /v1/paralelos/{aulaId}/asistencias`, `POST /v1/pases-de-lista`, `GET /v1/pases-de-lista/{paseId}` |
| Attendance (student) | `/attendance` | MPC-426 | `GET /v1/asistencias?estudianteId={sub}` |

A teacher manages their classrooms, students and announcements. A student sees the classrooms
that `GET /v1/aulas` returns for their session and reads the members and announcements of each
one. The current `classroom-service` still answers `403` when a student lists classrooms; the
screen explains that gap and lets the student open a classroom by the identifier of its link
instead of inventing a list. Creating a classroom and publishing an announcement send their
`Idempotency-Key`, kept across a retry so the service returns the first record instead of a
duplicate. Pinned announcements appear first and the screen keeps that order. Members that the
service returns as retired stay visible with a `Retirado` badge and offer no withdrawal action,
each withdrawal button names its student for screen readers, and cancelling a close or withdrawal
confirmation returns the focus to the button that opened it. Creating a classroom of another school
year while a year filter is active clears the filter, so the new classroom is visible at once.

A teacher chooses one of their active classrooms and a class date, marks each student with a radio
group and saves once. The request reuses a client record identifier per classroom, date and student
and a stable `Idempotency-Key` derived from the payload, so a retry after a lost answer returns the
first session instead of creating another one. The browser never sends the recorded time: the
screen shows the server time in `America/Guayaquil`.

The AUL facade registers the roll call atomically and does not publish a route to list, open or
close sessions. The screen therefore reads the session of the selected date from its records and
keeps it read-only; it explains that closing is not available instead of calling the internal ATT
route. A student reads only the records of their own `claims.sub`, with a cursor and a "Cargar más"
button. A representative sees a notice because no AUL route lists their linked students.

When a Module C service does not publish a route or cannot answer, the screens use the shared copy
in `features/c/failures.ts` (and the attendance messages): **Módulo no disponible**, **Información
no cargada** or **Información no guardada**. They never show a raw status code or an internal error;
specific states such as a missing classroom or a denied session keep their own explanation.

Start `classroom-service` on port 8090 and run the web development server. Vite forwards
`/api/v1/aulas`, `/api/v1/paralelos`, `/api/v1/pases-de-lista` and `/api/v1/asistencias` to it; the
rest of `/api` still goes to `identity-service`. The optional `CLASSROOM_PROXY_TARGET` variable
changes that destination. The classroom contract types are also **temporary and written by hand**
until `scripts/generate-api.mjs` can generate them.

## Public page of the platform

`/welcome` (`web/features/a/welcome`) presents the platform and where to get each application. It needs no
session: the route sits before `RequireAccess`, and the sign-in page links to it ("Conocer la plataforma").
It is part of this application, with the same components and tokens, and not a separate site. It follows the usual order of a
product page: a bar with the sections, a cover with a drawing of the product (invented data), what the platform will gather,
how it works in three steps, the principle that the prediction supports and does not decide (with an example alert), who
it is for, the downloads, the frequent questions, a closing call to sign in and a foot. Each section is a file of
`web/features/a/welcome`. A download
is offered only when its address is set when the application is built (`VITE_ANDROID_APK_URL`,
`VITE_ANDROID_VERSION`, `VITE_ANDROID_SHA256`, `VITE_DESKTOP_URL`, `VITE_DESKTOP_VERSION` and `VITE_DESKTOP_SHA256`, in the environment or in `.env.local`); otherwise the card says there is no
link yet. In QA and production nobody writes these variables: before building the web,
[`cd.yml`](../.github/workflows/cd.yml) reads what is published in the releases `descargas-qa` or `descargas-prod` and sets
the ones of the files that exist, with the installer of the laboratory of that web
([public downloads](../docs/ci.md#public-downloads)). The web needs no address: it is this application, so its card is always available and leads to the sign-in, as
do the "Iniciar sesión" buttons of the page (`/login`: the sign-in for someone without a session, the start page
for someone who has one). The three applications work the same (same account, same screens). The desktop
application is for Windows only. While developing (`pnpm dev`), a bar at the top simulates the page with every link
published (invented addresses) and with none, or opens it from `/welcome?downloads=with` and `?downloads=without`; a build
does not have that bar. The addresses end up in a public file: never write a secret
there. Only `https` addresses are accepted (or `http` on `localhost`).
## Installable web application and offline shell (MPC-428)

The production build is an installable Progressive Web App. `web/public/manifest.webmanifest`
defines the standalone window, theme and icons; `web/vite.config.ts` uses `vite-plugin-pwa` to
generate `sw.js` with a Workbox precache of the compiled interface (no API responses are cached).
`web/src/pwa/register.ts` registers it only in a production build outside the Electron shell, and
`web/src/pwa/install.ts` together with `PwaInstallPrompt` shows the install invitation only when the
browser fires `beforeinstallprompt`. The invitation appears on the public page and inside the
application shell, never inside the desktop application.

Without a connection the cached shell opens. If the saved session cannot be checked against
`identity-service`, `RequireAccess` shows **Sin conexión** with **Reintentar** instead of a generic
sign-in error; inside a signed-in session the existing offline banner stays visible. The full steps
and uninstallation notes are in [`docs/installation.md`](../docs/installation.md).

## Structure

```text
src/
├── components/   Atomic design: atoms, molecules, organisms, templates. A layer only imports
│                 from the layers below it (ESLint checks it).
├── pages/        Screens. A page is made of templates and organisms.
├── app/          Shell, routes and guards. Owned by module A.
├── auth/         Session of identity-service, token claims and roles.
├── navigation/   Section types, catalogue and the sections of each role.
├── i18n/         Message catalogue (es-EC).
└── styles/       Design tokens (DOC-UXD-03).
features/
├── a/            Sections of module A.
├── b/            Sections of module B.
└── c/            Sections of module C.
```

## How a module adds a screen

Each module owns its folder in `features/` and one module never imports another one (ESLint checks
it). The sections are in `features/<module>/sections.ts`. To add a screen, give the section a
`page`:

```ts
{ id: 'users', path: 'usuarios', label: 'Usuarios', /* … */
  page: lazy(() => import('./users/UsersPage')) }
```

The page is loaded when the section opens and receives the rest of the path, so it can have its own
sub-routes. Which sections each role sees is in `src/navigation/roleNavigation.ts`.

## Navigation

The home page only shows the applications (one tile per section), without a side bar. Inside an
application there is a side bar with its own options; its first item is the button that collapses it to
icons (the browser remembers the choice). The name of the application is not repeated there, it is in the header. On small screens the options are in a
bottom bar. The options of an application are the `pages` of its section:

```ts
pages: [
  { path: '', label: 'Resumen', description: '…', icon: LayoutGrid },
  { path: 'nuevo', label: 'Nuevo usuario', description: '…', icon: UserPlus, hidden: true }, // no side bar option
]
```

Without `pages`, an application only has its summary.

The help is always at the foot of the side bar, and under "Más" on small screens (WCAG 3.2.6).

## Header

On the home page the header shows the project and the institution. Inside an application it shows only a
button at the top left with the icon and the name of the application, which goes back to the applications
(so the side and bottom bars have no "Aplicaciones" option). When the pointer or the focus is on the button,
the icon becomes an arrow (`<`) to say that it goes back. The role stripes, the bell and the user menu stay.

## The form of a record

A record (today, one user) is one sheet, as the form of Odoo, so the width is used (the content is at most
1600 px wide):

- **In front of the breadcrumbs** (`PageActions` puts them there): "Guardar" and "Descartar", only while
  there is something to save (so there is no "Modificar" step), and the menu `ActionsMenu` ("Acciones"). The
  actions that the service does not offer yet (archive, duplicate, delete) are in the menu, dimmed, with
  the reason.
- **Metadata**: the identifier and the raw codes of a record are not shown. Debug mode is a switch in the user
  menu, under its own "Modo debug" divider, and only whoever may use it sees it (today the administrator;
  `canUseDebugMode`, to be a permission of identity-service, MPC-718). With it on, the menu of actions has
  "Metadatos", which opens them. The choice is remembered, but it has no effect for a role that may not use it.
- **In the sheet**: a band with the counters (`SmartButtons`: for what the tabs and the page do not already show, such as the
  state of the Keycloak account; not the roles, the sessions or the history) and the status bar
  (`StatusBar`); the name with its avatar; the data in two columns (`FieldGroup` and `Field`), where the fields that the
  active role may change (`editableFields`) are inputs and the rest is text; and the parts
  of the record in `Tabs` (a tinted bar, with the chosen tab raised and white).
- **Archived record**: a diagonal `Ribbon` on the corner of the card, and the status bar says it in text.
  The service only has `active`, so an account that is not active is shown as archived.
- The history (`RecordHistory`) goes after the sheet. The notices of saving (confirmation, failure, result)
  are above the sheet, not inside a tab, because "Guardar" does not depend on the tab.

Changing the name, the second name and the surname (inputs) and the photo (a "+" next to the initials, which opens a
dialog where the person chooses an image file; the web crops it to a 256 px square and keeps it as a small
`data:image` text) uses `PATCH /v1/users/{userId}`,
a **proposal** like `GET /v1/users`: identity-service does not have it yet, and the demo does. Uploading files needs a
place to store them (a file service): when there is one, the web sends the image there and `picture` becomes its
https address (`packages/core/src/identity/picture.ts` accepts both today). The user name, the
access method and the e-mail are not editable here (the e-mail has its own flow, with verification).

The roles table is always ready to change: "Nuevo" adds a row with the list of roles inside it (as many as
needed), the trash button marks a role to remove. Nothing is sent until "Guardar", and removing asks first
because it closes the sessions of the user. The sessions tab has no button: identity-service cannot list the
sessions of a person, so it says so, and closing them all is in the menu of actions.

## Notifications

The bell of the header, next to the user menu, opens `/notifications` for every role (DOC-UXD-02,
section 5.1). The server does not offer notifications yet, so the page says they are coming soon.

## Active role

The header has two stripes in the colour of the active role and a corner at the top right (a
triangle, a white gap and a stripe, `RoleCorner.tsx`). The role is always written with its icon. Buttons, links and focus do **not** change with the role. The colours are in
`src/styles/index.css` (`[data-role]`) and the icons in `src/components/atoms/roleStyle.ts`. All
custom roles share a neutral mark.

## Session

- The access token stays in memory. The refresh token is a cookie of identity-service that scripts
  cannot read. Nothing with a token is written to `localStorage` or `sessionStorage`; during the
  redirect `sessionStorage` keeps the PKCE verifier and the page to return to.
- After a reload the application renews the session with that cookie, without showing a screen.
- Signing out closes the session in identity-service, which also closes the one of Keycloak.
- The guard of the client only decides what to show. The server always authorizes.

## Tooling versions

The versions follow DOC-ARQ-13: the latest stable major, or one major behind.

| Tool | Version | Why |
| --- | --- | --- |
| ESLint | **9.39** (`~9.39.5`) | `eslint-plugin-jsx-a11y`, required by DOC-UXD-03, only declares support up to ESLint 9. ESLint 9 no longer receives fixes (it was replaced by 10 in February 2026). Move to 10 when the plugin supports it. |
| TypeScript | **6.0** (`~6.0.3`) | `typescript-eslint` does not support 7 yet. It is one major behind. |
| React Router | 7 | The version named in DOC-ARQ-13. 8 exists. |
| Vitest | 4 | One major behind 5. `@testing-library/jest-dom` 7, because 8 needs Vitest 5. |

## Local accounts

The service branch `feat/MPC-657-idn-local-accounts` exposes local account creation, sign-in,
renewal, closure and password changes. An ADM creates a local account under Users and roles.
The temporary password is shown once and must be changed on first sign-in. A signed-in local user
can change it at `/profile/password`. Access tokens stay in memory; the server keeps the web
refresh token in an HttpOnly cookie. Renewal happens on demand and uses Web Locks across tabs.
The `/api` proxy targets port 8081; deployments on a different origin require `IDN_WEB_ORIGINS`
on the service. Local end-to-end verification requires the service environment described there.

> **State:** on 2026-12-07 the lint, the type check, the unit tests, the builds and the browser tests
> (with a simulated API, in Edge) passed. The flow against a running `identity-service` has not been
> tried yet, neither in the web nor on a phone.

## Screens of the institution (tenant)

An ADM has two applications. "Módulos" (`/modules`), whose side-bar options are "Mis módulos" (the modules of the plan, installed for the institution) and "Catálogo de módulos" (the ones it can acquire or install), shows the modules of the plan as simple cards (name, state and one
line) with a search bar in front of the breadcrumbs (`CardGrid`); each card opens the page of the module
(`/modules/:code`, on the base sheet `RecordSheet`) with its code, state, plan, what it requires, what needs it and whether it
has screens, and the menu "Acciones" turns it on or off. `/modules/catalog` lists the modules outside the plan the same
way, without installing them. "Configuración" (`/settings`)
edits the data of the institution, with its AMIE code, sets the grading periods (`/settings/periods`) and has the access methods
(`/settings/access-methods`), where each row opens the page of the method, with the connection under it when its type has settings of its own (Keycloak today). The home page only shows the applications that have a screen. Every role gets its menu from
the active modules (`GET /v1/modules`); while that answer is missing, no optional module shows.

The data of the institution and the page of an access method share one base sheet
(`web/src/components/templates/RecordSheet.tsx`): a title with its "?", one card as wide as the page with the fields in two
columns (`RecordValue` makes each value as tall as a button so the columns line up), tabs under the fields for what a kind of
record has of its own, "Guardar" and "Descartar" in front of the breadcrumbs only with changes, the menu "Acciones" for
actions (turning an access method on or off), and the history (`RecordHistory`) below. The history of the institution and
the one of each module (who turned it on or off, and when) are **proposals** (`GET`/`POST /v1/institution/history` and
`/v1/modules/{code}/history`, not in the published contract yet). The institution also has a logo, changed from a file
(`LogoDialog`: PNG, JPG or WebP up to 5 MB, reduced to 256 px keeping its proportion and transparency, as `data:image`;
**proposal**: `logo` in `Institution`, which the real service will keep as an address when it has file storage). The photo of a
person and the logo share the reading of the file (`identity/imageFile.ts`). The module page says what the module does in
"Descripción".

- **Data of the institution** (HU-TEN-001): AMIE, funding, regime, education model, offer type, district
  and area. The institution is registered once, with the correction that leaves the AMIE, the funding,
  the regime, the district and the area written: the screen says what is missing and when it was
  registered (`registeredAt`). It only sends what changed, and a saved data can be corrected, not removed.
- **Grading periods** (HU-TEN-003, HU-TEN-005, MPC-719): the version that rules, the scheduled ones, a form
  to program a change for a coming school year (always after today) and the history with the archived
  versions. A scheduled version that no longer fits the institution (for example, it was programmed with
  4 periods and then the institution became fiscal) shows a warning, and it can be archived so that a
  corrected one starts the same day. Without the funding the screen asks to register it first.

The types follow the published contract of `tenant-service` (`libs/contracts/openapi/tenant-service.yaml` of
`mentorapredict-services`), and the development server forwards the routes to `TENANT_PROXY_TARGET` (port 8083). To see the screens
without any server, with invented data in memory:

```powershell
$env:VITE_DEMO='true'; pnpm --filter @mentorapredict/web dev
```

The demo also answers identity-service in memory (`packages/core/src/identity/demo.ts` and `accessDemo.ts`): 24 users,
the roles, and the access methods. The access methods start with five providers (local accounts and a Keycloak one
on, a second Keycloak one off and without a connection, Microsoft Entra ID and Active Directory not available yet). The first Keycloak one has a saved connection
and a history with two changes and a note. To see the failures of the screens: a provider that is not available cannot
be turned on, the last active one cannot be turned off, and in the connection with Keycloak the host `169.254.169.254`
is not allowed, an address with `caido` is unreachable, the realm `no-existe` does not exist, the secret `incorrecto` is
rejected, and changing the realm asks first because 12 accounts would stop working. A reload starts over.

### Audit (MPC-708)

The section "Auditoría" (administrator) follows the contract of `audit-service`
(`libs/contracts/openapi/audit-service.yaml` of `mentorapredict-services`); the development server forwards its routes to
`AUDIT_PROXY_TARGET` (port 8101). It has five options:

- **Registros**: the log, the most recent first, with the filters that the service gives (type, service, person, days) and
  "Cargar más" with the cursor of the service. The search, the filters and the groups of the table work on what is loaded.
  A record opens read only, with its changes (a personal data shows only its fingerprint) and its chain of hashes. Every
  query is recorded by the service as an access to the log, and the screen says so. A link such as `/audit?actorId=…`
  opens the list already filtered.
- **Integridad**: the signed checkpoints and the button "Verificar la cadena", which does not change anything.
- **Alertas**: unusual volume of reads, gaps in the sequence of a service, a service that went silent, and a failed
  integrity check.
- **Accesos a un dato**: with which roles and for what one record was seen, without naming anybody. A record of the log and
  a breach link to it.
- **Brechas**: registering an incident, what it reached and the 24 hours to notify the people affected. A breach cannot be
  changed or deleted, and the application does not send the notice.

The demo answers it too (`packages/core/src/audit/demo.ts`): 60 invented records with a chain of hashes, three signed
checkpoints and three alerts. Open the screen with `?demo-audit=tampered` to see how a record that someone changed
is found by the verification (the hashes of the demo are not cryptographic).

### Integrations (proposal)

The section "Integraciones" (administrator, `/integrations`) lets the institution set up the connections that the
platform needs with other systems and with language models. **integration-service does not exist yet**: the contract is
a proposal (`packages/core/src/integrations/contract.ts`), the development server forwards its routes to
`INTEGRATION_PROXY_TARGET` (port 8102, also a proposal) and every screen says "En desarrollo". The browser never talks
to n8n or to a model provider: it talks to the service, which keeps the secrets. A key goes in and never comes out;
the answers only say whether one is stored.

- **Conexiones**: n8n, a webhook, Anthropic, OpenAI, Azure OpenAI or an Ollama server of the institution. What each
  provider asks for (address, model, key) is in `PROVIDER_RULES` (`texts.ts`), and the form shows only that. A new
  connection is created off and untested. Its page edits the name, the address, the model and the key, tests the
  connection, and turns it on or off from "Acciones". Changing the address, the model or the key asks for a new test.
- **Envíos**: what was sent through the connections (an event to n8n, a request to a model) and whether it arrived,
  newest first, with a filter by connection and by state. Each connection also has them in its tab "Envíos".

What data may go to a model (and which) is a decision of the product and of privacy, since the platform holds data of
minors: these screens only set up the connection and decide nothing about it.

The demo answers it too (`packages/core/src/integrations/demo.ts`): an n8n that works, a webhook with an address that does
not exist (its test fails, and works once the address is corrected) and a model that is off. A "test" only applies
those rules; nothing leaves the computer.
