# Installation guide

MentoraPredict can be used in three ways: from the browser, installed as a Progressive Web App
(PWA), or with the Windows desktop application. All of them load the same web interface from `web/`
and use the same sign-in and session of Module A. There is no second interface or separate login.

## Progressive Web App (Windows, Android, iPadOS)

### Requirements

- The published site must be served over HTTPS. `http://localhost` is accepted for local checks.
- A current Chromium-based browser (Chrome or Edge) on Windows, macOS, Linux or Android offers the
  in-app invitation. Safari on iPadOS and macOS installs from **Share > Add to Home Screen**.
- The browser needs one visit with a working connection so the service worker can store the
  interface. Data screens still need a connection: the application does not store student or
  classroom records for offline reading.

### Install from the browser

1. Open the institution's MentoraPredict address. For example, open `/welcome` if you are not signed
   in yet.
2. When the browser allows installation, a notice appears: **Instale MentoraPredict en este equipo**.
   Select **Instalar aplicación** and confirm the browser dialog.
3. If you selected **Ahora no**, or the notice is not shown, use the install icon in the address bar
   or the browser menu **Instalar MentoraPredict** / **Aplicaciones > Instalar este sitio como
   aplicación**. The invitation is offered again on a later visit.
4. The application opens in its own window without browser tabs. Sign in with the same account and
   methods as in the browser; redirect providers still open in the default browser and return to the
   application.

On Android, use the same notice or **Chrome menu > Agregar a la pantalla principal > Instalar**. On
iPadOS, use **Compartir > Agregar a la pantalla de inicio**. The installed icon uses the
MentoraPredict artwork from `web/public/icons/`.

### Offline behaviour

The service worker (`web/src/pwa/register.ts`) precaches only the static application shell: HTML,
JavaScript, CSS, fonts and icons. It does not cache API answers, classroom data, attendance records
or access tokens.

- The public page and the interface open without a connection.
- If a saved session cannot be verified with `identity-service`, the application shows **Sin
  conexión** with a **Reintentar** action instead of a generic sign-in failure.
- While signed in, a banner says **Sin conexión. Algunas acciones no estarán disponibles hasta que
  vuelva la red.** when navigation goes offline.
- After the connection returns, select **Reintentar** or reload. Actions that change data wait for
  the service; the interface never shows unconfirmed changes.

### Updates and removal

- The service worker uses `autoUpdate` (`web/vite.config.ts`): a new deployment is fetched on the
  next visit, and old precaches are removed.
- To uninstall, use the browser's installed-app controls, the operating system's application list,
  or remove the shortcut. The browser site data can be cleared separately.

## Windows desktop application

The Electron shell (`desktop/`) packages the same compiled web interface for Windows.

1. Download `MentoraPredict-Setup-<lab>.exe` from the institution's installer link or from the
   [public downloads](ci.md#public-downloads) section of the CI documentation.
2. Run the installer. It installs for the current Windows user, so administrator rights are not
   required. The installer is not signed yet, so Windows may warn about an unknown publisher;
   confirm the file comes from the institution before continuing.
3. Open **MentoraPredict** from the Start menu. The window loads the bundled interface; the API
   address is fixed when the installer is built (`MENTORA_API_URL`).
4. Sign in with a local account inside the window, or select Keycloak and finish in the system
   browser. The browser returns through `mentorapredict://callback`. The refresh token stays in the
   main process, encrypted with the Windows account, and never reaches the web window.
5. The window has no Node.js access, runs with `contextIsolation` and `sandbox`, and serves its
   files with a restrictive Content Security Policy. It does not register a service worker or offer
   to install the PWA: it already is the installed application.

Each new version is a new installer. Uninstall it from **Settings > Apps > Instalado recientemente**
or **Aplicaciones**. Offline, the window still opens and explains that the session cannot be
checked; server data requires a connection.

## Check it locally

From the repository root:

```bash
pnpm install --frozen-lockfile
pnpm --filter @mentorapredict/web build
pnpm --filter @mentorapredict/web exec vite preview --outDir dist --port 4173
```

Open <http://localhost:4173/welcome>. In the browser developer tools, **Application > Manifest** and
**Application > Service workers** should show `manifest.webmanifest` with the icons and an active
`sw.js`. The automated checks are:

```bash
pnpm --filter @mentorapredict/web exec playwright test e2e/pwa.e2e.ts
pnpm --filter @mentorapredict/desktop run e2e:app
```

`e2e/pwa.e2e.ts` verifies the manifest and icons, the registration of the service worker, the
browser installability checks and the offline screen. It also checks that the browser reports no
installability errors. The desktop end-to-end test opens the Electron window at 1280 and 1920 px
wide, verifies there is no horizontal overflow, and confirms that Node.js, an extra preload API or
a service worker are not exposed.

The generated Lighthouse reports for the compiled web application are in
[`docs/evidence/lighthouse-mobile.html`](evidence/lighthouse-mobile.html) and
[`docs/evidence/lighthouse-desktop.html`](evidence/lighthouse-desktop.html).

## Troubleshooting

- **No install invitation**: the browser may have declined it earlier, the connection may not be
  HTTPS, or the page may still be loading the manifest. Use the browser's install menu; the app
  still registers its service worker.
- **The application opens offline but says the session cannot be checked**: this is expected until
  the device reaches `identity-service`. Select **Reintentar** after reconnecting.
- **A desktop installer shows a publisher warning**: the installer is not code-signed yet. Verify
  its source and SHA-256 when one is published.
- **Wrong desktop environment or API**: each installer targets one environment. Ask the
  institution for the installer that matches its API address.
