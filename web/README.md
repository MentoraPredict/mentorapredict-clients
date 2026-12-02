# Web application

React 19, Vite, TypeScript and Tailwind CSS. It signs in with Keycloak (OIDC, code flow with PKCE).
See `.env.example` in the root for the settings and `docs/infrastructure.md` for the local setup.

## Run it locally

The web signs in with the local Keycloak of `mentorapredict-services`, which has no users. You need
Docker, Node 24 (`.nvmrc`) and a clone of `mentorapredict-services` with its `.env` (see its README).

```powershell
# 1. Keycloak (in mentorapredict-services). Wait until it is "healthy": the first start takes minutes.
cd ..\Mentorapredict-services
docker compose --profile keycloak up -d keycloak
docker compose --profile keycloak ps

# 2. Settings of the web (in this repository). Git ignores .env.local.
cd ..\Mentorapredict-clients
Copy-Item .env.example .env.local
pnpm install

# 3. A fictitious user, with the roles that you want to try. It prints the password once.
node web/scripts/dev-user.mjs --roles ADM,DOC

# 4. The web, on http://localhost:5173 (the port that Keycloak accepts).
pnpm --filter @mentorapredict/web dev
```

To stop Keycloak: `docker compose --profile keycloak stop keycloak keycloak-postgres` in
`mentorapredict-services`. Other commands:

```bash
pnpm --filter @mentorapredict/web test
pnpm check            # from the root: lint, typecheck, test and build
```

## How it connects to the back end

The web talks to two different things, and never to Active Directory or a database:

| Service | For what | Status |
| --- | --- | --- |
| **Keycloak** | Sign-in (OIDC, code flow with PKCE) and the access token. It is the only one that issues tokens. | Done in MPC-275 |
| **`identity-service`** (REST, through the facade of module A) | Operations on accounts, roles, access methods and sessions. It validates the token that Keycloak issued. | The screens of MPC-597 to MPC-603 call it |

Signing in does not go through `identity-service`: the browser is redirected to Keycloak and comes
back with a code. From then on, a call to the API will carry the access token as a bearer token, and
the server decides what is allowed.

## Structure

```text
src/
├── components/   Atomic design: atoms, molecules, organisms, templates. A layer only imports
│                 from the layers below it (ESLint checks it).
├── pages/        Screens. A page is made of templates and organisms.
├── app/          Shell, routes and guards. Owned by module A.
├── auth/         OIDC client, token claims and roles.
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

## Session

- The access token and the refresh token stay in memory. Nothing with a token is written to
  `localStorage`, `sessionStorage` or cookies.
- After a reload the application asks Keycloak again without showing a screen, using its session.
- The guard of the client only decides what to show. The server always authorizes.

## Tooling versions

The versions follow DOC-ARQ-13: the latest stable major, or one major behind.

| Tool | Version | Why |
| --- | --- | --- |
| ESLint | **9.39** (`~9.39.5`) | `eslint-plugin-jsx-a11y`, required by DOC-UXD-03, only declares support up to ESLint 9. ESLint 9 no longer receives fixes (it was replaced by 10 in February 2026). Move to 10 when the plugin supports it. |
| TypeScript | **6.0** (`~6.0.3`) | `typescript-eslint` does not support 7 yet. It is one major behind. |
| React Router | 7 | The version named in DOC-ARQ-13. 8 exists. |
| Vitest | 4 | One major behind 5. `@testing-library/jest-dom` 7, because 8 needs Vitest 5. |
