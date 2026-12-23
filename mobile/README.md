# Mobile application

React Native with Expo (SDK 58), Expo Router and TypeScript.

## Run it on an Android phone

You need Node 24 (`.nvmrc`) and, on the phone, the free **Expo Go** application. The phone and the
computer must be on the same Wi-Fi network. To use the local backend, connect the phone by USB
instead: see [Use the local backend](#use-the-local-backend).

```powershell
pnpm install
pnpm --filter @mentorapredict/mobile start
```

Scan the QR code with Expo Go. If Windows asks, allow Node on private networks. `Ctrl+C` stops it.

The development server of Expo uses port **8082**, not its default 8081: the local environment of
`mentorapredict-services` publishes identity-service on 8081. Both scripts, `start` and `web`, set it,
so the two can run at the same time.

A preview in the browser (`pnpm --filter @mentorapredict/mobile web`) helps with the layout, but it
does not show how a phone behaves.

Other commands:

```bash
pnpm --filter @mentorapredict/mobile test
pnpm --filter @mentorapredict/mobile build   # exports the Android bundle to dist/
pnpm check                                   # from the root: lint, typecheck, test and build
```

## Use the local backend

The application signs in and calls identity-service. Over USB, `adb reverse` makes `localhost` of the
phone (or of an emulator) point to your computer, so no address of your network is written anywhere
and Keycloak keeps its issuer, `http://localhost:8180`.

1. In `mentorapredict-services`, add the address of Expo Go to `.env`, next to the secret of the
   client `identity-service` of Keycloak (its README explains both), and start identity-service and
   Keycloak:

   ```bash
   # In .env
   IDN_SIGN_IN_RETURN_URLS=http://localhost:5173/callback,mentorapredict://callback,exp://127.0.0.1:8082/--/callback

   docker compose --profile keycloak up -d --build
   ```

2. Copy [`.env.example`](.env.example) to `mobile/.env` (ignored by Git) and remove the `#` of
   `EXPO_PUBLIC_API_BASE_URL`.
3. On the phone, turn on **USB debugging** (developer options), connect the cable and accept the
   computer. Then, in PowerShell:

   ```powershell
   $adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
   & $adb devices                      # the phone must appear as "device"
   & $adb reverse tcp:8081 tcp:8081    # identity-service
   & $adb reverse tcp:8082 tcp:8082    # Expo
   & $adb reverse tcp:8180 tcp:8180    # Keycloak
   pnpm --filter @mentorapredict/mobile start --localhost
   ```

4. Press `a` in that terminal, or scan the QR code with Expo Go.

`adb reverse` is lost when the cable is unplugged: run those lines again. Restart Expo after changing
`mobile/.env`. To sign in with Keycloak, identity-service must have created the account
(`POST /v1/accounts`): existing in Keycloak is not enough.

The preview in the browser cannot call identity-service, which does not allow other origins (CORS).

| What you see | Likely cause |
| --- | --- |
| "Esta versión no tiene configurado el servidor" | `mobile/.env` is missing or Expo was not restarted |
| "El servidor no responde" or "No pudimos consultar las formas de ingreso" | A container is down or the `adb reverse` lines are missing |
| The browser shows an error before the page of Keycloak | The return address is not in `IDN_SIGN_IN_RETURN_URLS`, or Expo was started without `--localhost` |
| "No pudimos ingresar" after the password of Keycloak | identity-service did not create that account |
| `Cannot find native module` when the project is opened again | Close Expo Go completely and open the project again |
| "No tiene permiso" | The account does not have the role `ADM` |

## Sign-in

identity-service is the only issuer of the sessions (MPC-659). With Keycloak, the application opens
`/v1/redirect-sign-ins` in the browser of the phone with a **PKCE** challenge, receives a one-time
code at `mentorapredict://callback` and exchanges it for the same session as a local account. The
application never talks to Keycloak nor sees its password or tokens.

The access token stays in memory; only the refresh token is kept, in the secure store of the phone
(Keystore or Keychain), and it is replaced each time it is used. The session comes back when the
application is opened again. Signing out closes the session in identity-service and empties the
store; identity-service also closes the one of Keycloak, so the next sign-in asks for the password.

It needs `EXPO_PUBLIC_API_BASE_URL` ([`.env.example`](.env.example)). A production build only accepts
an HTTPS address.

The first screen asks `GET /v1/login-methods` and shows only the active methods of the institution.
With more than one, the person chooses first; only the form of the chosen method appears.
When the server does not answer, there is no way to sign in: it says so and offers to ask again.

| Return address | Where |
| --- | --- |
| `mentorapredict://callback` | An installed build |
| `exp://<address>:<port>/--/callback` | Expo Go; it must be added exactly to `IDN_SIGN_IN_RETURN_URLS` |

> **State:** on 2026-12-07 the sign-in through identity-service passed its tests with a simulated
> server. It has not been tried on a phone or against the service, whose part (MPC-613) is not merged.

Local accounts use a user name and password in the application (MPC-657), with a mandatory change
of a temporary password on first sign-in. Active Directory awaits MPC-283; Google, Microsoft and
the other providers await MPC-612. Local users can change their password from their profile.

### Test sign-in

Only while developing, and only when asked for with `EXPO_PUBLIC_DEMO=true` in `mobile/.env`: the first
screen offers a test sign-in with a choice of roles and a preview of every method. The invented
local credentials `docente` / `Temporal123!` show the temporary-password flow, and password changes
are simulated. The data lives in memory; nothing talks to a server. A production build does not contain it.

## Scope on a phone

Consultations, approvals and urgent actions (ADR-0041, MPC-614). Creating accounts, defining roles and
their permissions, denying permissions, correcting the data of the institution, turning modules on or off,
registering breaches and configuring access providers stay on the web. Of the settings, the phone only reads
the data of the institution and has the approval of support.

The consultations of modules, institution and audit log came after that decision: ADR-0041 and MPC-614 do
not list them yet.

| Screen | Path | Task | Server contract |
| --- | --- | --- | --- |
| Roles of a user (consultation) | `/usuarios/asignar-roles` | MPC-630 | `GET /v1/users/{userId}/roles` |
| Revoke sessions | `/usuarios/sesiones` | MPC-632 | `POST /v1/users/{userId}/session-revocations` |
| Support access | `/configuracion/soporte` | MPC-634 | **None yet**: preview with disabled controls |
| Change email | `/perfil/correo` | MPC-635 | **None yet**: preview with disabled controls |
| People (consultation) | `/usuarios/personas` | MPC-736 | `GET /v1/users` |
| Modules (consultation) | `/modulos` | MPC-736 | `GET /v1/module-settings` |
| Data of the institution (consultation) | `/configuracion/institucion` | MPC-736 | `GET /v1/institution`, `GET /v1/parameters` |
| Audit alerts | `/auditoria/alertas` | MPC-736 | `GET /v1/anomaly-alerts` |
| Breaches and what they reached | `/auditoria/brechas` | MPC-736 | `GET /v1/breaches`, `GET /v1/breaches/{breachId}` |
| Audit records | `/auditoria/registros` | MPC-736 | `GET /v1/audit-records` |
| Classrooms (consultation) | `/aulas` | MPC-427 | `GET /v1/aulas` |
| Classroom detail, members and announcements (consultation) | `/aulas/{aulaId}` | MPC-427 | `GET /v1/aulas/{aulaId}`, `GET /v1/aulas/{aulaId}/miembros`, `GET /v1/aulas/{aulaId}/anuncios` |
| Attendance (consultation) | `/asistencia` | MPC-427 | `GET /v1/asistencias`, `GET /v1/paralelos/{aulaId}/asistencias`, `GET /v1/pases-de-lista/{paseId}` |

The names of who did something come from `GET /v1/users`; without it the screens show the start of the
identifier. The emergency access is not offered on the phone.

### Classrooms and attendance on a phone (MPC-427)

`/aulas` and `/asistencia` are read-only. They consume the same AUL facade and OpenAPI contract as the
web and never call ATT or the internal services. The session and its token come from the Module A shell;
there is no separate sign-in or token store. The service remains the authority on what each role and
relationship may see.

- **Student:** sees the classrooms where they are enrolled and can open one by a shared link when the
  list is not available. Opens the classroom detail with its data, announcements and members. Consults
  their own attendance in a date range (last 30 days by default), with summary and pagination.
- **Teacher:** lists the classrooms of the institution, filters them by school year, and opens a
  classroom with its details, announcements and members. In attendance, chooses an active classroom and
  a date to consult the saved roll call: session state, times in `America/Guayaquil`, summary and each
  student's saved state. When no roll call exists for that date, the screen says so.
- **Representative:** sees an honest notice that representative attendance consultation is not
  published by the service yet.
- **Not on the phone:** creating or closing classrooms, enrolling or withdrawing students, publishing
  announcements, writing or correcting roll call, offline writes, push notifications and app-store
  distribution. Those remain on the web or outside this task.

With `EXPO_PUBLIC_DEMO=true`, the in-memory demonstration also includes invented classrooms, members,
announcements and attendance.

Applications of modules B and C without a screen yet say "Próximamente".

## Distribution

The Android application is delivered as an APK built with Gradle in GitHub Actions
([`mobile-apk.yml`](../.github/workflows/mobile-apk.yml); ADR-0040, proposed; DOC-A-INF-07).
The Expo project has no EAS build profile: the existing Gradle workflow is the build profile of the
mobile application and is kept compatible with this task.

The APK is built only for `arm64-v8a` (64-bit ARM), which shortens the build: **it does not
install on 32-bit phones**.

> **State:** the workflow is written. No signed build has been published yet.

### What triggers a build

| Event | Build | Signature | Kept |
| --- | --- | --- | --- |
| Pull request to `qa` or `main` that changes `app.json` or `package.json` of the application, the APK workflow or the actions it uses (job of `ci.yml`) | Test | Debug key, no secrets | 5 days |
| Manual run of `Móvil · APK` | Test | Debug key, no secrets | 5 days |
| Merge into `qa` that changes the application or what it depends on | Pre-production | Team key | 30 days |
| The same, merged into `main` | Production | Team key | 30 days |
| Pull request to `dev`, or merge into it | None | | |

A merge is published by [`cd.yml`](../.github/workflows/cd.yml), which does not repeat the tests: the
CI of the pull request ran them. The run fails, without an APK, when the address of the API cannot be
found, for example because the session of the laboratory ended.

The signed APK of a merge is also uploaded to the [public downloads](../docs/ci.md#public-downloads),
as `MentoraPredict.apk`.

### Version

Nothing is written in the repository: both numbers are set on the runner.

- **Version name:** from the tags of the repository (DOC-GES-09), calculated by
  [`app-version.sh`](../.github/scripts/app-version.sh): `X.Y.Z-rc.N` on `qa` and `X.Y.Z` on `main`.
  Commits that publish no version (`docs`, `ci`, `chore`...) keep the last stable one. Test builds,
  and any build made before the first version, keep the version of `app.json`.
- **Build number** (`versionCode`): the run number of the workflow, which only grows.

### Environments and signing secrets

They are in **Settings, Environments** of the repository. Limit each one to its branch
(*Deployment branches and tags*, *Selected branches*).

| Environment | Branch |
| --- | --- |
| `MOVIL-QA` | `qa` |
| `MOVIL-PROD` | `main` |

| Name | Kind | Content |
| --- | --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Secret | The keystore file, in base64 |
| `ANDROID_KEYSTORE_PASSWORD` | Secret | Password of the keystore |
| `ANDROID_KEY_ALIAS` | Secret | Alias of the key (`mentorapredict`) |
| `ANDROID_KEY_PASSWORD` | Secret | Password of the key. A PKCS12 keystore uses the same as the keystore |

The address of the API and the name of the institution are not set here: see
[settings of GitHub](../.github/ENVIRONMENT-SETUP.md).

Both environments hold the same key: the two builds share the application ID, so a phone can be
updated from one to the other.

### Signing key

Create it once, **outside the repository** (`keytool` comes with the JDK). The step by step guide, in
Spanish, with every question of `keytool` and what to answer, is in
[`docs/android-signing.md`](../docs/android-signing.md). In short:

```powershell
keytool -genkeypair -v -keystore "$HOME\mentorapredict-release.jks" -alias mentorapredict -keyalg RSA -keysize 2048 -validity 10000
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\mentorapredict-release.jks")) | Set-Clipboard
```

The second command copies the value of `ANDROID_KEYSTORE_BASE64`.

Custody:

- One person of the team is responsible for the key. **Not named yet** (MPC-637).
- The file and its password are kept in a password manager, with a second copy in another place.
  GitHub secrets cannot be read back, so they are not a backup.
- If the key is lost, installed applications cannot be updated: they have to be uninstalled and
  installed again.
- If the key leaks, create a new one, replace the secrets in both environments and reinstall.

### Publish

1. Merge `dev` into `qa` through a pull request.
2. In **Actions, CD**, open the run and download the artifact of the APK (it needs a GitHub account). It
   holds the APK and its checksum.
3. Compare the checksum (`Get-FileHash <file>.apk -Algorithm SHA256`), copy the APK to the phone,
   allow the installation from that source and try it.
4. Merge `qa` into `main` through a pull request approved by the course instructor.

### Roll back

Android does not install a lower build number over a higher one, so a rollback is a new build:

1. In a branch from `dev`, revert the faulty change and name the commit `fix(mobile): revert ...`.
   The default message of `git revert` publishes no new version.
2. Promote it to `qa` and `main`. The new APK installs over the faulty one and keeps its data.

If it cannot wait, uninstall the application and install the previous APK (the data kept on the phone
is lost). Artifacts expire after 30 days. **This procedure has not been tried yet.**

### Build on your computer

An alternative when GitHub Actions is not available. It needs JDK 17 and the Android SDK
(`ANDROID_HOME`), for example from Android Studio, and several gigabytes of free memory and disk.

```powershell
pnpm install
pnpm --filter @mentorapredict/mobile exec expo prebuild --platform android --no-install
cd mobile/android
.\gradlew.bat assembleRelease "-PreactNativeArchitectures=arm64-v8a"
```

On Linux or macOS use `./gradlew`. The APK is left in `android/app/build/outputs/apk/release/`,
signed with the debug key: it is only for tests. `mobile/android/` is generated and ignored by Git;
run `git status` afterwards and discard what `expo prebuild` changes in `package.json`. The full
compilation has not been tried on a computer of the team.

### Out of scope in this phase

Google Play, the App Store, distribution on iOS and over-the-air updates (postponed, MPC-626): every
change is a new APK.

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
├── auth/         The sign-in with PKCE, the secure store and the API client.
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
