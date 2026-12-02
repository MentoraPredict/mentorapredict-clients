# Mobile application

React Native with Expo (SDK 58), Expo Router and TypeScript.

## Run it on an Android phone

You need Node 24 (`.nvmrc`) and, on the phone, the free **Expo Go** application. The phone and the
computer must be on the same Wi-Fi network.

```powershell
pnpm install
pnpm --filter @mentorapredict/mobile start
```

Scan the QR code with Expo Go. If Windows asks, allow Node on private networks. `Ctrl+C` stops it.

A preview in the browser (`pnpm --filter @mentorapredict/mobile web`) helps with the layout, but it
does not show how a phone behaves.

Other commands:

```bash
pnpm --filter @mentorapredict/mobile test
pnpm --filter @mentorapredict/mobile build   # exports the Android bundle to dist/
pnpm check                                   # from the root: lint, typecheck, test and build
```

## Sign-in

The real sign-in is **not available yet**: the Keycloak realm has no client for the application
(MPC-615), and the sign-in itself is MPC-620.

While developing, the first screen offers a **test sign-in** with a choice of roles, and the screens
answer with invented data that lives in memory. Nothing talks to a server. A production build does
not contain it, and shows that the sign-in is not available.

## Scope on a phone

Consultations, approvals and urgent actions (ADR-0041, MPC-614). Creating accounts, defining roles, direct
permissions and configuring access providers stay on the web.

| Screen | Path | Task | Server contract |
| --- | --- | --- | --- |
| Roles of a user (consultation) | `/usuarios/asignar-roles` | MPC-630 | `GET /v1/users/{userId}/roles` |
| Revoke sessions | `/usuarios/sesiones` | MPC-632 | `POST /v1/users/{userId}/session-revocations` |
| Support access | `/usuarios/soporte` | MPC-634 | **None yet**: preview with disabled controls |
| Change email | `/perfil/correo` | MPC-635 | **None yet**: preview with disabled controls |

The applications of teachers, students and families say "Próximamente": their screens belong to
modules B and C.

## Distribution

**Not available yet** (MPC-617). The Android application will be a signed APK built with Gradle in
GitHub Actions: merging into `qa` publishes the pre-production build and merging into `main` the
production one (ADR-0040, proposed; DOC-A-INF-07). Over-the-air updates are postponed, so every
change is a new APK. The signing key and its passwords never enter this repository.

## Icon

`assets/logo.svg` is the source of the logo. The PNG files next to it are exported from it: `icon.png`
(1024 px on white), `adaptive-icon.png` and `monochrome-icon.png` (Android, transparent, inside the
safe zone) and `favicon.png`. The icon shows in an installed build, not inside Expo Go.

## Navigation

Decided in ADR-0041 (proposed), with the components described in DOC-UXD-06. The home page shows the
applications of the active role. The header has the bell of the **notifications** next to the user
menu, as on the web. Every screen has the same bottom bar, for every role: **Inicio**, **Buscar** and
**Más** (account, about the application, sign-out and the help, always in the same place by
WCAG 3.2.6).

Inside an application with several options there is a side rail: a strip of icons that expands to
show their names over the content. The active role colours the header, with two stripes and a corner,
and is always written with its name and icon.

The search finds the applications and options of the role. Searching people or documents and the
notifications need the server, which does not offer them yet.

## Structure

```text
src/
├── app/          Routes (Expo Router): the home page and one route for every application.
├── screens/      Screens of the shell, which belongs to module A.
├── components/   Atomic design: atoms, molecules, organisms, templates (ESLint checks the layers).
├── navigation/   Catalogue of sections and the applications of each role.
├── auth/         The sign-in and the API client.
├── demo/         Test sign-in and invented data, only while developing.
└── theme/        Design tokens (DOC-UXD-03).
features/
├── a/            Sections and screens of module A.
├── b/            Sections of module B.
└── c/            Sections of module C.
```

Roles, sections, role colours, the identity contract and the API client come from
`packages/core`, shared with the web. The user interface is not shared (DOC-UXD-04, section 2.1).

A module adds a screen by giving its section `pages` in `features/<module>/sections.ts`:

```ts
{ id: 'attendance', icon: CalendarCheck, pages: [
  { path: '', label: 'Pase de lista', description: '…', icon: CalendarCheck, screen: RollCallScreen },
] }
```

## Tests

Jest with `jest-expo` and Testing Library for React Native. DOC-ARQ-13 names Vitest for the clients,
but React Native needs the Jest preset of Expo.
