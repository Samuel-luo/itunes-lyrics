import { app, shell, BrowserWindow, Notification } from 'electron'
import { execFileSync } from 'child_process'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { loadSparkleBridgeForApp } from 'electron-sparkle-updater'
import icon from '../../resources/icon.png?asset'
import makeWindowControllable from './window-controls'
import listenMedia from './media-listener.js'
import fetchLyricsHandler from './lyrics-fetch'
import liquidGlass from 'electron-liquid-glass'

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 600,
    height: 110,
    minHeight: 110,
    show: false,
    autoHideMenuBar: true,
    frame: false,
    transparent: true,
    vibrancy: undefined,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      backgroundThrottling: false
    }
  })

  mainWindow.removeMenu()
  mainWindow.setAlwaysOnTop(true, 'floating')

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.on('did-finish-load', () => {
    // 🪄 Apply effect, get handle
    const glassId = liquidGlass.addView(mainWindow.getNativeWindowHandle(), {
      //   tintColor: '#ffffff00'
    })
    liquidGlass.unstable_setVariant(glassId, 20)

    makeWindowControllable(mainWindow)
    listenMedia(mainWindow)
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

async function startSparkleUpdates(): Promise<void> {
  const bridge = await loadSparkleBridgeForApp((message) => {
    console.error(message)
  })
  if (!bridge) {
    return
  }

  const plistPath = join(process.resourcesPath, '..', 'Info.plist')
  const appcastUrl = execFileSync(
    'plutil',
    ['-extract', 'SUFeedURL', 'raw', '-o', '-', plistPath],
    {
      encoding: 'utf8'
    }
  ).trim()
  const publicEdKey = execFileSync(
    'plutil',
    ['-extract', 'SUPublicEDKey', 'raw', '-o', '-', plistPath],
    {
      encoding: 'utf8'
    }
  ).trim()

  if (!appcastUrl || !publicEdKey || publicEdKey === 'SPARKLE_ED_PUBLIC_KEY_PLACEHOLDER') {
    console.error('Sparkle update feed is not configured')
    return
  }

  bridge.setEventHandler((event) => {
    if (event.type === 'error') {
      console.error(event.message ?? event)
      return
    }
    if (event.type === 'update-downloaded') {
      bridge.installUpdateOnQuit()
      if (Notification.isSupported()) {
        new Notification({
          title: app.getName(),
          body: 'A new version is ready. It will be installed when you quit.'
        }).show()
      }
    }
  })

  if (!bridge.init({ appcastUrl, publicEdKey })) {
    console.error('Sparkle failed to initialize')
    return
  }

  bridge.setAutomaticChecks(true)
  bridge.checkForUpdates()
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  if (process.platform === 'darwin') {
    app.dock?.setIcon(icon)
  }

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  fetchLyricsHandler()

  if (app.isPackaged) {
    void startSparkleUpdates()
  }

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  app.quit()
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
