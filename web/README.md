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
| Create account | `/usuarios/crear-cuenta` | MPC-597 | `POST /v1/accounts` |
| Access providers | `/metodos-de-acceso` | MPC-600, MPC-610 | `GET`, `POST`, `PUT /v1/access-providers` |
| Custom roles | `/usuarios/roles` | MPC-598 | `/v1/permissions`, `/v1/roles` |
| Roles of a user | `/usuarios/asignar-roles` | MPC-611 | `/v1/users/{userId}/roles` |
| Revoke sessions | `/usuarios/sesiones` | MPC-601 | `/v1/users/{userId}/session-revocations` |
| Direct permissions | `/usuarios/permisos` | MPC-599 | **None yet**: preview with disabled controls |
| Connection with Keycloak | `/metodos-de-acceso/conexion-keycloak` | MPC-674 | `/v1/keycloak-configuration` (not in `dev` yet) |
| History and notes (first on the connection with Keycloak) | `/metodos-de-acceso/conexion-keycloak` and `/usuarios/enlazar-keycloak` | MPC-676 | `/v1/keycloak-configuration/history`, `/v1/users/{userId}/history` (not in `dev` yet) |
| Link accounts of Keycloak | `/usuarios/enlazar-keycloak` | MPC-675 | `/v1/users`, `/v1/keycloak-accounts`, `/v1/users/{userId}/keycloak-account` (not in `dev` yet) |
| Support access | `/usuarios/soporte` | MPC-602 | **None yet**: preview, institution side only |
| Change email | `/perfil/correo` | MPC-603 | **None yet**: preview with disabled controls |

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
| Classrooms | `/aulas` | MPC-421, MPC-425 | `GET`, `POST /v1/aulas` |
| Classroom | `/aulas/{aulaId}` | MPC-421, MPC-425 | `GET /v1/aulas/{aulaId}`, `POST /v1/aulas/{aulaId}/cierre` |
| Members | `/aulas/{aulaId}` | MPC-421, MPC-425 | `GET`, `POST /v1/aulas/{aulaId}/miembros`, `DELETE /v1/aulas/{aulaId}/miembros/{estudianteId}` |
| Announcements | `/aulas/{aulaId}` | MPC-425 | `GET`, `POST /v1/aulas/{aulaId}/anuncios` |
| Attendance (teacher) | `/asistencia` | MPC-426 | `GET /v1/paralelos/{aulaId}/asistencias`, `POST /v1/pases-de-lista`, `GET /v1/pases-de-lista/{paseId}` |
| Attendance (student) | `/asistencia` | MPC-426 | `GET /v1/asistencias?estudianteId={sub}` |

A teacher manages their classrooms, students and announcements. A student sees the classrooms
that `GET /v1/aulas` returns for their session and reads the members and announcements of each
one. The current `classroom-service` still answers `403` when a student lists classrooms; the
screen explains that gap and lets the student open a classroom by the identifier of its link
instead of inventing a list. Creating a classroom and publishing an announcement send their
`Idempotency-Key`, kept across a retry so the service returns the first record instead of a
duplicate. Pinned announcements appear first and the screen keeps that order.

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

Start `classroom-service` on port 8090 and run the web development server. Vite forwards
`/api/v1/aulas`, `/api/v1/paralelos`, `/api/v1/pases-de-lista` and `/api/v1/asistencias` to it; the
rest of `/api` still goes to `identity-service`. The optional `CLASSROOM_PROXY_TARGET` variable
changes that destination. The classroom contract types are also **temporary and written by hand**
until `scripts/generate-api.mjs` can generate them.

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
{ id: 'users', path: 'usuarios', label: 'Usuarios y roles', /* … */
  page: lazy(() => import('./users/UsersPage')) }
```

The page is loaded when the section opens and receives the rest of the path, so it can have its own
sub-routes. Which sections each role sees is in `src/navigation/roleNavigation.ts`.

## Navigation

The home page only shows the applications (one tile per section), without a side bar. Inside an
application there is a side bar with its own options and the way back to the applications. It can be
collapsed to icons, and the browser remembers the choice. On small screens the options are in a
bottom bar. The options of an application are the `pages` of its section:

```ts
pages: [
  { path: '', label: 'Resumen', description: '…', icon: LayoutGrid },
  { path: 'crear-cuenta', label: 'Crear cuenta', description: '…', icon: UserPlus },
]
```

Without `pages`, an application only has its summary.

The help is always at the foot of the side bar, and under "Más" on small screens (WCAG 3.2.6).

## Notifications

The bell of the header, next to the user menu, opens `/notificaciones` for every role (DOC-UXD-02,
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
can change it at `/perfil/contrasena`. Access tokens stay in memory; the server keeps the web
refresh token in an HttpOnly cookie. Renewal happens on demand and uses Web Locks across tabs.
The `/api` proxy targets port 8081; deployments on a different origin require `IDN_WEB_ORIGINS`
on the service. Local end-to-end verification requires the service environment described there.

> **State:** on 2026-12-07 the lint, the type check, the unit tests, the builds and the browser tests
> (with a simulated API, in Edge) passed. The flow against a running `identity-service` has not been
> tried yet, neither in the web nor on a phone.

## Screens of the institution (tenant)

An ADM turns the contracted modules on and off under `/configuracion` and edits the data of the
institution, with its AMIE code, under `/configuracion/institucion`. `/configuracion/catalogo` lists the modules outside
the plan, without installing them. The home page only shows the applications that have a screen. Every role gets its menu from
the active modules (`GET /v1/modules`); while that answer is missing, no optional module shows.

`tenant-service` does not exist yet. The routes follow `docs/proposals/tenant-service.openapi.yaml`,
and the development server forwards them to `TENANT_PROXY_TARGET` (port 8083). To see the screens
without any server, with invented data in memory:

```powershell
$env:VITE_DEMO='true'; pnpm --filter @mentorapredict/web dev
```
