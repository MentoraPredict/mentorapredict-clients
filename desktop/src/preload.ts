import { contextBridge, ipcRenderer } from 'electron'

// The whole bridge of the window (DOC-UXD-04, section 17). A sandboxed preload cannot import other
// files of the application, so the address is written here; main.ts registers the same scheme.
contextBridge.exposeInMainWorld('mentoraDesktop', {
  returnUri: 'mentorapredict://callback',
  openSignIn: (url: string) => ipcRenderer.invoke('sign-in:open', url),
})
