import { app, BrowserWindow, ipcMain, Menu, net, protocol, safeStorage, session, shell } from 'electron'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createApiForwarder } from './api'
import { APP_ORIGIN, callbackPage, findLink, LINK_SCHEME, providerUrl } from './signIn'
import { createTokenStore } from './tokenStore'
import { serveWeb } from './webFiles'

// Only while developing and testing: an installed application ignores these variables.
const fromEnvironment = (name: string) => (app.isPackaged ? undefined : process.env[name] || undefined)

const userData = fromEnvironment('MENTORA_USER_DATA')
if (userData) app.setPath('userData', userData)

// `secure` gives the window what the web needs: Web Crypto for PKCE and Web Locks for the session.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
])

let window: BrowserWindow | null = null
/** A link is only followed after this application opened the browser to sign in. */
let expectingReturn = false

function focusWindow() {
  if (window?.isMinimized()) window.restore()
  window?.focus()
}

function createWindow() {
  window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    show: false,
    title: 'MentoraPredict',
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  window.once('ready-to-show', () => window?.show())
  window.on('closed', () => (window = null))

  const outside = (url: string) => {
    if (url.startsWith('https://')) void shell.openExternal(url)
  }
  // The window never leaves the application: other addresses open in the browser.
  window.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(`${APP_ORIGIN}/`)) return
    event.preventDefault()
    outside(url)
  })
  window.webContents.setWindowOpenHandler(({ url }) => {
    outside(url)
    return { action: 'deny' }
  })

  void window.loadURL(`${APP_ORIGIN}/`)
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  const built = JSON.parse(readFileSync(join(__dirname, 'config.json'), 'utf8')) as { apiUrl: string }
  const apiUrl = fromEnvironment('MENTORA_API_URL') ?? built.apiUrl

  if (!fromEnvironment('MENTORA_SKIP_PROTOCOL')) {
    // Run from the sources, Windows also needs to know which script Electron opens.
    if (process.defaultApp) app.setAsDefaultProtocolClient(LINK_SCHEME, process.execPath, [resolve(process.argv[1]!)])
    else app.setAsDefaultProtocolClient(LINK_SCHEME)
  }

  // Windows starts the application again to hand it the link; the first one receives it here.
  app.on('second-instance', (_event, argv) => {
    focusWindow()
    const link = findLink(argv)
    const page = link ? callbackPage(link) : null
    if (!page || !expectingReturn) return
    expectingReturn = false
    void window?.loadURL(page)
  })

  ipcMain.handle('sign-in:open', async (event, url: unknown) => {
    const target = providerUrl(apiUrl, url)
    if (!event.senderFrame?.url.startsWith(`${APP_ORIGIN}/`) || !target) throw new Error('Sign-in not allowed')
    expectingReturn = true
    await shell.openExternal(target)
  })

  void app.whenReady().then(() => {
    const store = createTokenStore(join(app.getPath('userData'), 'session.bin'), safeStorage)
    // net.fetch follows the proxy and the certificates of Windows, as the browser does.
    const forward = createApiForwarder(apiUrl, store, (input, init) =>
      net.fetch(input as string, { ...init, credentials: 'omit' }),
    )
    const web = join(__dirname, 'web')

    protocol.handle('app', (request) => {
      const url = new URL(request.url)
      if (url.host !== 'localhost') return new Response(null, { status: 404 })
      return url.pathname.startsWith('/api/') ? forward(request) : serveWeb(web, url.pathname)
    })

    // Nothing of the web needs the camera, the location or notifications; only copying text.
    session.defaultSession.setPermissionRequestHandler((_contents, permission, allow) =>
      allow(permission === 'clipboard-sanitized-write'),
    )
    if (app.isPackaged) Menu.setApplicationMenu(null)
    createWindow()
  })

  app.on('window-all-closed', () => app.quit())
}
