import { execFileSync } from 'child_process'
import { join } from 'path'
import { app, BrowserWindow, ipcMain } from 'electron'
import { is } from '@electron-toolkit/utils'
import axios from 'axios'
import { loadSparkleBridgeForApp, type SparkleBridge } from 'electron-sparkle-updater'
import type { UpdateState } from '../shared/update'

let sparkle: SparkleBridge | null = null
let updateWindow: BrowserWindow | null = null
let mainWindow: BrowserWindow | null = null
let manualCheck = false
let installing = false
let replacingStaleUpdate = false
let dropNextSparkleError = false
let replacedSparkleVersion = ''
let sparkleUpdateEpoch = 0
let appcastUrl = ''

let state: UpdateState = {
  phase: 'idle',
  currentVersion: app.getVersion(),
  version: '',
  percent: 0,
  message: '',
  manual: false
}

function setState(patch: Partial<UpdateState>): void {
  state = { ...state, ...patch, currentVersion: app.getVersion(), manual: manualCheck }
  if (updateWindow && !updateWindow.isDestroyed()) {
    updateWindow.webContents.send('update:state', state)
  }
}

function versionParts(version: string): number[] {
  return version
    .trim()
    .replace(/^v/i, '')
    .split('.')
    .map((part) => {
      const value = Number.parseInt(part, 10)
      return Number.isFinite(value) ? value : 0
    })
}

function isNewerVersion(latest: string, current: string): boolean {
  const left = versionParts(latest)
  const right = versionParts(current)
  const length = Math.max(left.length, right.length)
  for (let index = 0; index < length; index += 1) {
    const next = left[index] ?? 0
    const previous = right[index] ?? 0
    if (next > previous) {
      return true
    }
    if (next < previous) {
      return false
    }
  }
  return false
}

async function fetchLatestSparkleVersion(): Promise<string | null> {
  if (!appcastUrl) {
    return null
  }
  const response = await axios.get<string>(appcastUrl, { responseType: 'text' })
  const item = response.data.match(/<item\b[\s\S]*?<\/item>/i)?.[0]
  if (!item) {
    return null
  }
  const version =
    item.match(/sparkle:shortVersionString="([^"]+)"/i)?.[1] ??
    item.match(/<sparkle:shortVersionString>([^<]+)/i)?.[1] ??
    item.match(/sparkle:version="([^"]+)"/i)?.[1] ??
    item.match(/<sparkle:version>([^<]+)/i)?.[1]
  return version?.trim() || null
}

function presentOrReplaceSparkleUpdate(version: string, present: () => void): void {
  if (installing || !version) {
    present()
    return
  }
  const epoch = ++sparkleUpdateEpoch
  void fetchLatestSparkleVersion()
    .then((latest) => {
      if (epoch !== sparkleUpdateEpoch) {
        return
      }
      if (latest && isNewerVersion(latest, version)) {
        if (replacedSparkleVersion === version) {
          replacedSparkleVersion = ''
          present()
          return
        }
        replacedSparkleVersion = version
        replaceStaleSparkleUpdate()
        return
      }
      replacedSparkleVersion = ''
      replacingStaleUpdate = false
      dropNextSparkleError = false
      present()
    })
    .catch(() => {
      if (epoch !== sparkleUpdateEpoch) {
        return
      }
      replacingStaleUpdate = false
      present()
    })
}

function replaceStaleSparkleUpdate(): void {
  if (replacingStaleUpdate) {
    return
  }
  sparkleUpdateEpoch += 1
  replacingStaleUpdate = true
  dropNextSparkleError = true
  installing = false
  sparkle?.discardDownloadedUpdate()
  setState({
    phase: 'checking',
    version: '',
    percent: 0,
    message: '正在检查更新…'
  })
  sparkle?.checkForUpdates()
}

function loadUpdatePage(window: BrowserWindow): void {
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    void window.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/update.html`)
    return
  }
  void window.loadFile(join(__dirname, '../renderer/update.html'))
}

function openUpdateWindow(): void {
  if (updateWindow && !updateWindow.isDestroyed()) {
    updateWindow.show()
    updateWindow.focus()
    updateWindow.webContents.send('update:state', state)
    return
  }

  updateWindow = new BrowserWindow({
    width: 420,
    height: 260,
    resizable: false,
    minimizable: false,
    maximizable: false,
    closable: false,
    fullscreenable: false,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#f4f4f4',
    title: '检查更新',
    parent: mainWindow ?? undefined,
    alwaysOnTop: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  if (process.platform === 'darwin') {
    updateWindow.setWindowButtonVisibility(false)
  }

  updateWindow.on('ready-to-show', () => {
    updateWindow?.show()
    updateWindow?.webContents.send('update:state', state)
  })
  updateWindow.on('close', (event) => {
    if (updateWindow && !updateWindow.isClosable()) {
      event.preventDefault()
    }
  })
  updateWindow.on('closed', () => {
    updateWindow = null
  })
  loadUpdatePage(updateWindow)
}

function closeUpdateWindow(): void {
  if (updateWindow && !updateWindow.isDestroyed()) {
    updateWindow.setClosable(true)
    updateWindow.close()
  }
  updateWindow = null
}

async function initSparkle(): Promise<void> {
  sparkle = await loadSparkleBridgeForApp((message) => {
    console.error(message)
  })
  if (!sparkle) {
    return
  }

  const plistPath = join(process.resourcesPath, '..', 'Info.plist')
  appcastUrl = execFileSync('plutil', ['-extract', 'SUFeedURL', 'raw', '-o', '-', plistPath], {
    encoding: 'utf8'
  }).trim()
  const publicEdKey = execFileSync(
    'plutil',
    ['-extract', 'SUPublicEDKey', 'raw', '-o', '-', plistPath],
    { encoding: 'utf8' }
  ).trim()

  if (!appcastUrl || !publicEdKey || publicEdKey === 'SPARKLE_ED_PUBLIC_KEY_PLACEHOLDER') {
    console.error('Sparkle update feed is not configured')
    sparkle = null
    return
  }

  sparkle.setEventHandler((event) => {
    if (event.type === 'checking') {
      if (replacingStaleUpdate) {
        replacingStaleUpdate = false
      }
      setState({ phase: 'checking', message: '正在检查更新…', percent: 0 })
      if (manualCheck) {
        openUpdateWindow()
      }
      return
    }
    if (replacingStaleUpdate && event.type !== 'error') {
      return
    }
    if (event.type === 'update-available') {
      const version = event.version ?? ''
      presentOrReplaceSparkleUpdate(version, () => {
        if (!['downloading', 'extracting', 'downloaded', 'installing'].includes(state.phase)) {
          setState({
            phase: 'available',
            version,
            message: version ? `发现新版本 ${version}` : '发现新版本',
            percent: 0
          })
        }
        openUpdateWindow()
      })
      return
    }
    if (event.type === 'download-progress') {
      const extracting = event.phase === 'apply'
      setState({
        phase: extracting ? 'extracting' : 'downloading',
        percent: Math.round(event.percent ?? 0),
        message: extracting ? '正在准备更新…' : '正在下载更新…'
      })
      openUpdateWindow()
      return
    }
    if (event.type === 'update-downloaded') {
      const version = event.version ?? state.version
      presentOrReplaceSparkleUpdate(version, () => {
        setState({
          phase: 'downloaded',
          version,
          percent: 100,
          message: '更新已下载，安装后会重新打开应用'
        })
        openUpdateWindow()
        if (installing) {
          sparkle?.installUpdateNow()
        }
      })
      return
    }
    if (event.type === 'update-not-available') {
      setState({
        phase: 'not-available',
        version: '',
        percent: 0,
        message: '当前已是最新版本'
      })
      if (manualCheck) {
        openUpdateWindow()
      }
      manualCheck = false
      return
    }
    if (event.type === 'error') {
      if (replacingStaleUpdate || dropNextSparkleError) {
        dropNextSparkleError = false
        return
      }
      setState({
        phase: 'error',
        message: event.message || '检查更新失败'
      })
      if (manualCheck || updateWindow) {
        openUpdateWindow()
      }
      manualCheck = false
    }
  })

  if (!sparkle.init({ appcastUrl, publicEdKey })) {
    console.error('Sparkle failed to initialize')
    sparkle = null
    return
  }

  sparkle.setAutomaticChecks(true)
}

export function setUpdateMainWindow(window: BrowserWindow): void {
  mainWindow = window
  window.on('closed', () => {
    if (mainWindow === window) {
      mainWindow = null
    }
    closeUpdateWindow()
  })
}

export async function startUpdater(): Promise<void> {
  if (!app.isPackaged) {
    return
  }
  if (process.platform !== 'darwin') {
    return
  }
  await initSparkle()
  sparkle?.checkForUpdates()
}

function restoreSparkleUpdateState(version: string, phase: UpdateState['phase']): void {
  if (state.phase !== 'checking') {
    return
  }
  setState({
    phase,
    version,
    percent: phase === 'downloaded' ? 100 : 0,
    message:
      phase === 'downloaded'
        ? '更新已下载，安装后会重新打开应用'
        : version
          ? `发现新版本 ${version}`
          : '发现新版本'
  })
}

function refreshDownloadedSparkleUpdate(version: string, phase: UpdateState['phase']): void {
  const epoch = ++sparkleUpdateEpoch
  void fetchLatestSparkleVersion()
    .then((latest) => {
      if (epoch !== sparkleUpdateEpoch) {
        return
      }
      if (latest && version && isNewerVersion(latest, version)) {
        replacedSparkleVersion = version
        replaceStaleSparkleUpdate()
        return
      }
      restoreSparkleUpdateState(version, phase)
    })
    .catch(() => {
      if (epoch !== sparkleUpdateEpoch) {
        return
      }
      restoreSparkleUpdateState(version, phase)
    })
}

export function checkForUpdatesManually(): void {
  if (['downloading', 'extracting', 'installing'].includes(state.phase)) {
    manualCheck = true
    openUpdateWindow()
    return
  }

  if (state.phase === 'downloaded' || state.phase === 'available') {
    manualCheck = true
    if (is.dev || !app.isPackaged) {
      openUpdateWindow()
      return
    }
    const version = state.version
    const phase = state.phase
    setState({
      phase: 'checking',
      version,
      percent: phase === 'downloaded' ? 100 : 0,
      message: '正在检查更新…'
    })
    openUpdateWindow()
    refreshDownloadedSparkleUpdate(version, phase)
    return
  }

  manualCheck = true
  setState({
    phase: 'checking',
    version: '',
    percent: 0,
    message: '正在检查更新…',
    manual: true
  })
  openUpdateWindow()

  if (is.dev || !app.isPackaged) {
    setState({
      phase: 'available',
      version: '1.4.0',
      percent: 0,
      message: '发现新版本 1.4.0'
    })
    return
  }

  if (process.platform !== 'darwin' || !sparkle) {
    setState({
      phase: 'unsupported',
      message: '当前环境无法检查更新'
    })
    return
  }

  sparkle.checkForUpdates()
}

function confirmUpdate(): void {
  if (is.dev || !app.isPackaged) {
    if (state.phase === 'downloaded') {
      setState({ phase: 'installing', message: '正在安装更新…' })
      return
    }
    if (state.phase === 'available') {
      setState({
        phase: 'downloading',
        percent: 94,
        message: '正在下载更新…'
      })
      return
    }
    setState({
      phase: 'downloaded',
      percent: 100,
      message: '更新已下载，安装后会重新打开应用'
    })
    return
  }

  installing = true
  if (state.phase === 'downloaded') {
    setState({ phase: 'installing', message: '正在安装更新…' })
    sparkle?.installUpdateNow()
    return
  }

  if (state.phase !== 'available') {
    return
  }

  setState({
    phase: 'downloading',
    message: '正在下载更新…'
  })
  sparkle?.downloadUpdate()
}

function cancelUpdate(): void {
  installing = false
  manualCheck = false
  replacingStaleUpdate = false
  dropNextSparkleError = false
  replacedSparkleVersion = ''
  sparkleUpdateEpoch += 1
  sparkle?.discardDownloadedUpdate()
  closeUpdateWindow()
}

export function registerUpdateIpc(): void {
  ipcMain.handle('update:getState', () => state)
  ipcMain.handle('update:confirm', () => {
    confirmUpdate()
  })
  ipcMain.handle('update:cancel', () => {
    cancelUpdate()
  })
}
