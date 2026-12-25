# Desktop application

Electron around the web application (ADR-0031, MPC-680): the same screens, no second interface. For
Windows.

## How it works

- The window loads `app://localhost/`, the compiled web that travels inside the application.
- The web asks `/api/...` on that address and the main process forwards it to the API. The services
  need no CORS for the application.
- The refresh token never reaches the window. The main process takes it from the cookie, keeps it
  encrypted with the Windows account (`safeStorage`) and sends it back on the session routes.
- The session lasts as in the web: 30 minutes without use and 10 hours altogether, because office
  computers may be shared. The application signs in as the client `WEB`.
- Keycloak opens in the browser of the computer and comes back with `mentorapredict://callback`,
  which the application registers the first time it starts.
- The window exposes only `returnUri` and `openSignIn` through the context bridge. The web skips
  the PWA service worker and the install invitation inside Electron, so the same screens run
  without registering a second application or worker.

The installation steps for both the Windows installer and the installable web application are in
[`docs/installation.md`](../docs/installation.md).

## Commands

From this folder:

| Command | What it does |
| --- | --- |
| `pnpm start` | Compiles and opens the application |
| `pnpm test` | Unit tests |
| `pnpm e2e:app` | Compiles and tests the application in Electron against a simulated service |
| `pnpm package` | Writes the installer in `release/` |

The first run downloads Electron, and the first installer also downloads the tools of
electron-builder.

## The address of the API

`MENTORA_API_URL` says which API the application uses. It is read **when the application is built**
and stays inside the installer: each environment needs its own. Without it, `http://localhost:8081`
(identity-service on your computer). It must use `https`, except on your computer.

```powershell
$env:MENTORA_API_URL = 'https://<api>/qa'; pnpm package
```

The other local services (classrooms, tenant) listen on other ports. To reach them all from your
computer, start the web (`pnpm dev` in `web/`) and use its proxy:
`MENTORA_API_URL=http://localhost:5173/api`.

## What the server needs

`IDN_SIGN_IN_RETURN_URLS` of identity-service must contain `mentorapredict://callback`, the same
address as the mobile application. The local `compose.yml` of mentorapredict-services already has it.

## Publishing

`.github/workflows/desktop-installer.yml` builds the installers after a merge into `qa` or `main`
(called by `cd.yml`), or by hand, and leaves them as downloadable files of the run: in `qa` one for each laboratory in use, with
the address of its API; in `main`, the one of production. Without the address the run fails. After a
merge, `cd.yml` also uploads them to the [public downloads](../docs/ci.md#public-downloads), as
`MentoraPredict-Setup-<lab>.exe`. What GitHub needs is in
[settings of GitHub](../.github/ENVIRONMENT-SETUP.md).

## Not yet

- **Signature.** Windows warns about an unknown publisher when the installer is opened.
- **Automatic updates.** Each change is a new installer.
- macOS and Linux, offline work, MQTT signals, and opening files and printing in batches.
