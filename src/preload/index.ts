import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { UpdateState } from '../shared/update'

// Custom APIs for renderer
const customAPI = {
  sendWindowControl: (action) => ipcRenderer.send(action),
  onItunesMusicUpdate: (callback) =>
    ipcRenderer.on('itunes-music-update', (_event, data) => callback(data)),
  onItunesTimeCalibrate: (callback) =>
    ipcRenderer.on('itunes-time-calibrate', (_event, data) => callback(data)),
  fetchLyrics: (music: CurrentMusic) => ipcRenderer.invoke('fetch-lyrics', music),
  setIgnoreMouseEvents: (ignore: boolean) => ipcRenderer.send('set-ignore-mouse-events', ignore),
  getUpdateState: () => ipcRenderer.invoke('update:getState'),
  confirmUpdate: () => ipcRenderer.invoke('update:confirm'),
  cancelUpdate: () => ipcRenderer.invoke('update:cancel'),
  onUpdateState: (callback: (state: UpdateState) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: UpdateState): void => {
      callback(state)
    }
    ipcRenderer.on('update:state', listener)
    return () => {
      ipcRenderer.removeListener('update:state', listener)
    }
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electronAPI', { ...electronAPI, ...customAPI })
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electronAPI = electronAPI
}
