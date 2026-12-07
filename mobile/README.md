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

The application calls identity-service with the token of the session. Over USB, `adb reverse` makes
`localhost` of the phone (or of an emulator) point to your computer, so no address of your network is
written anywhere and Keycloak keeps its issuer, `http://localhost:8180`.

1. In `mentorapredict-services`, start identity-service and Keycloak:

   ```bash
   docker compose --profile keycloak up -d --build
   ```

2. Copy [`.env.example`](.env.example) to `mobile/.env` (ignored by Git) and remove the `#` of
   `EXPO_PUBLIC_API_BASE_URL`, `EXPO_PUBLIC_OIDC_ISSUER` and `EXPO_PUBLIC_OIDC_CLIENT_ID`.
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
`mobile/.env`. To sign in, the realm needs the client described below, and the account the role `ADM`
and the attribute `tid` for the screens of users.

The preview in the browser cannot call identity-service, which does not allow other origins (CORS).

| What you see | Likely cause |
| --- | --- |
| "Esta versión no tiene configurado el servidor" | `mobile/.env` is missing or Expo was not restarted |
| "El servidor no responde" or "No pudimos consultar las formas de ingreso" | A container is down or the `adb reverse` lines are missing |
| Keycloak shows an error of the client or of the redirect address | The client below is missing (a realm created before it must be recreated, see `mentorapredict-services`) or Expo was started without `--localhost` |
| `Cannot find native module` when the project is opened again | Close Expo Go completely and open the project again |
| "No tiene permiso" | The account does not have the role `ADM` |
| "Usuario no encontrado" for an account of Keycloak | identity-service has no record of it: creating the account in Keycloak does not register it there |

## Sign-in

Authorization code with **PKCE** in the browser of the phone (MPC-620). The application never sees
the password typed in Keycloak and has no client secret. The access token stays in memory; only the
refresh token is kept, in the secure store of the phone (Keystore or Keychain), and it is replaced
each time it is used. The session comes back when the application is opened again. Signing out revokes
the refresh token and empties the store, and the next sign-in asks for the account again.

It needs `EXPO_PUBLIC_API_BASE_URL`, `EXPO_PUBLIC_OIDC_ISSUER` and `EXPO_PUBLIC_OIDC_CLIENT_ID`
([`.env.example`](.env.example)). A production build only accepts HTTPS addresses.

The first screen asks `GET /v1/login-methods` and shows only the active methods of the institution.
When the server does not answer, it says so, offers to ask again and keeps the sign-in with Keycloak.

### Client of Keycloak

The client of the application belongs to `mentorapredict-services`, which registers it in the local
realm (MPC-615):

| Setting | Value |
| --- | --- |
| Client ID | `mentora-mobile` |
| Type | Public, standard flow, PKCE `S256` required |
| Redirect URI of an installed build | `mentorapredict://callback` |
| Redirect URI of Expo Go over USB, **only in the local realm** | `exp://127.0.0.1:8082/--/callback` |
| Claims | The same as `mentora-web`: audience `mentora-api`, `roles`, `tid`, `idp` |
| Refresh token | Rotated, and its reuse revokes the session |

> **State:** on 2026-12-04, from an Android phone connected by USB with Expo Go 58, the sign-in
> against the local Keycloak, signing out and the roles of a user read from identity-service were
> verified. A successful revocation of sessions has not been tried: the local environment of
> `mentorapredict-services` does not give identity-service the settings of the administration API of
> Keycloak (`IDN_KEYCLOAK_*`). An emulator and an installed build have not been tried either.

Local accounts use a user name and password in the application (MPC-657), with a mandatory change
of a temporary password on first sign-in. Active Directory awaits MPC-283; Google, Microsoft and
the other providers await MPC-612 or MPC-613. Local refresh tokens are stored separately in the
secure store and rotated on demand. Local users can change their password from their profile.

### Test sign-in

Only while developing, and only when asked for with `EXPO_PUBLIC_DEMO=true` in `mobile/.env`: the first
screen offers a test sign-in with a choice of roles and a preview of every method. The invented
local credentials `docente` / `Temporal123!` show the temporary-password flow, and password changes
are simulated. The data lives in memory; nothing talks to a server. A production build does not contain it.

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

The Android application is delivered as an APK built with Gradle in GitHub Actions
([`mobile-apk.yml`](../.github/workflows/mobile-apk.yml); ADR-0040, proposed; DOC-A-INF-07).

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

Nothing is built unless the checks of [`ci.yml`](../.github/workflows/ci.yml) pass on the same
commit.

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
| `EXPO_PUBLIC_INSTITUTION_NAME` | Variable, optional | Public, see [`.env.example`](.env.example) |
| `EXPO_PUBLIC_API_BASE_URL` | Variable | Public: HTTPS address of the API. Without it the build cannot sign in |
| `EXPO_PUBLIC_OIDC_ISSUER` | Variable | Public: HTTPS address of the realm. Without it the build cannot sign in |
| `EXPO_PUBLIC_OIDC_CLIENT_ID` | Variable | Public: client of the application |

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
2. In **Actions, Móvil · APK**, open the run and download its artifact (it needs a GitHub account). It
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
