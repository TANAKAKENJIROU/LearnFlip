import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  nativeImage,
  net,
  protocol,
  screen,
} from 'electron'
import fs from 'fs'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import { parseCsvVocabulary } from './csv-import.js'
import { createDatabaseService, type DatabaseService } from './database.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

let mainWindow: BrowserWindow | null = null
let presentationWindow: BrowserWindow | null = null
let db: DatabaseService

export interface PresentationSession {
  cards: { entryId: string; term: string; meaning: string }[]
  intervalMs: number
  deckOrder: string[]
  runMode?: 'forward' | 'random'
}

let presentationSession: PresentationSession | null = null

const isDev = !app.isPackaged

// Must run before any BrowserWindow so Windows jump lists use LearnFlip, not Electron
app.setName('LearnFlip')
if (process.platform === 'win32') {
  app.setAppUserModelId('com.learnflip.app')
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
])

function registerAppProtocol() {
  protocol.handle('app', (request) => {
    const { pathname } = new URL(request.url)
    const relativePath = pathname === '/' ? '/index.html' : pathname
    const filePath = path.join(__dirname, '../dist', decodeURIComponent(relativePath))
    return net.fetch(pathToFileURL(filePath).toString())
  })
}

function detectUiLanguage(): string {
  const locale = app.getLocale().toLowerCase()
  if (locale.startsWith('vi')) return 'vi'
  if (locale.startsWith('ja')) return 'ja'
  return 'en'
}

function getAppIcon() {
  const candidates = [
    path.join(__dirname, '../build/icon.ico'),
    path.join(__dirname, '../build/icon.png'),
    path.join(process.resourcesPath, 'build/icon.ico'),
    path.join(process.resourcesPath, 'build/icon.png'),
    path.join(process.resourcesPath, 'icon.ico'),
    path.join(process.resourcesPath, 'icon.png'),
  ]
  for (const iconPath of candidates) {
    if (fs.existsSync(iconPath)) {
      const img = nativeImage.createFromPath(iconPath)
      if (!img.isEmpty()) return img
    }
  }
  return undefined
}

function getPreloadPath() {
  return path.join(__dirname, 'preload.cjs')
}

function loadRenderer(win: BrowserWindow, hash = '') {
  if (isDev) {
    void win.loadURL(`http://127.0.0.1:5173/#${hash}`)
    return
  }
  const cleanHash = hash.replace(/^\/?/, '')
  const url = cleanHash ? `app://local/index.html#${cleanHash}` : 'app://local/index.html'
  void win.loadURL(url)
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 640,
    title: 'LearnFlip',
    icon: getAppIcon(),
    show: true,
    backgroundColor: '#F9FAFB',
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  loadRenderer(mainWindow, '/')
  mainWindow.on('closed', () => {
    mainWindow = null
    if (presentationWindow) presentationWindow.close()
  })
}

function createPresentationWindow() {
  if (presentationWindow) {
    presentationWindow.focus()
    return
  }

  const size = 720
  const alwaysOnTop = db.getSetting('presentationAlwaysOnTop', false)
  presentationWindow = new BrowserWindow({
    width: size,
    height: size,
    minWidth: Math.round(420 * 0.7),
    minHeight: Math.round(420 * 0.7),
    title: 'LearnFlip',
    icon: getAppIcon(),
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    frame: false,
    alwaysOnTop,
    // Disable OS resize so dragging the center never changes size
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
    },
  })

  loadRenderer(presentationWindow, '/presentation')
  presentationWindow.on('closed', () => {
    presentationWindow = null
    presentationSession = null
    mainWindow?.webContents.send('presentation:closed')
  })
}

function registerIpc() {
  ipcMain.handle('settings:getAll', () => {
    const stored = db.getSetting<string | null>('uiLanguage', null)
    const uiLanguage = stored ?? detectUiLanguage()
    if (!stored) db.setSetting('uiLanguage', uiLanguage)
    return {
      uiLanguage,
      intervalMs: db.getSetting('intervalMs', 3000),
      flipAnimation: db.getSetting('flipAnimation', true),
      presentationFontScale: db.getSetting('presentationFontScale', 1),
      showProgressInPresentation: db.getSetting('showProgressInPresentation', false),
      uiTheme: db.getSetting('uiTheme', 'light'),
      runMode: db.getSetting('runMode', 'forward'),
      presentationTheme: db.getSetting('presentationTheme', 'light'),
      presentationTermColor: db.getSetting('presentationTermColor', '#111827'),
      presentationMeaningColor: db.getSetting('presentationMeaningColor', '#1e40af'),
      presentationAlwaysOnTop: db.getSetting('presentationAlwaysOnTop', false),
    }
  })

  ipcMain.handle('app:getLocale', () => detectUiLanguage())

  ipcMain.handle('settings:set', (_e, key: string, value: unknown) => {
    db.setSetting(key, value)
    if (key === 'presentationAlwaysOnTop' && presentationWindow) {
      presentationWindow.setAlwaysOnTop(Boolean(value))
    }
    for (const win of BrowserWindow.getAllWindows()) {
      win.webContents.send('settings:changed', { key, value })
    }
  })

  ipcMain.handle('decks:list', () => {
    return db.listDecks().map((d) => {
      const stats = db.deckStats(d.id)
      return { ...d, entryCount: stats.total, visibleCount: stats.visible }
    })
  })

  ipcMain.handle('decks:create', (_e, name: string, description?: string, topicId?: string | null) => {
    return db.createDeck(name, description, topicId)
  })

  ipcMain.handle('decks:update', (_e, id: string, patch: Record<string, unknown>) => {
    db.updateDeck(id, patch as {
      name?: string
      description?: string
      cover_path?: string | null
      topic_id?: string | null
    })
  })

  ipcMain.handle('decks:delete', (_e, id: string) => {
    db.deleteDeck(id)
  })

  ipcMain.handle('topics:list', () => db.listTopics())

  ipcMain.handle('topics:create', (_e, name: string) => db.createTopic(name))

  ipcMain.handle('topics:update', (_e, id: string, patch: Record<string, unknown>) => {
    db.updateTopic(id, patch as { name?: string; sort_order?: number })
  })

  ipcMain.handle('topics:delete', (_e, id: string) => {
    db.deleteTopic(id)
  })

  ipcMain.handle('entries:list', (_e, deckId: string) => db.listEntries(deckId))

  ipcMain.handle('entries:add', (_e, deckId: string, term: string, meaning: string) =>
    db.addEntry(deckId, term, meaning),
  )

  ipcMain.handle('entries:update', (_e, id: string, patch: Record<string, unknown>) => {
    db.updateEntry(id, patch as { term?: string; meaning?: string; visible?: boolean })
  })

  ipcMain.handle('entries:delete', (_e, id: string) => db.deleteEntry(id))

  ipcMain.handle('entries:toggleVisible', (_e, id: string, visible: boolean) => {
    db.updateEntry(id, { visible })
  })

  ipcMain.handle('search:query', (_e, query: string, deckIds?: string[]) =>
    db.searchEntries(query, deckIds),
  )

  ipcMain.handle('dialog:openCsv', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openFile'],
      filters: [{ name: 'CSV', extensions: ['csv', 'txt'] }],
    })
    if (result.canceled || !result.filePaths[0]) return null
    return result.filePaths[0]
  })

  ipcMain.handle('dialog:openImage', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
    })
    if (result.canceled || !result.filePaths[0]) return null
    return result.filePaths[0]
  })

  ipcMain.handle('import:csv', (_e, csvPath: string, deckName: string, description?: string, topicId?: string | null) => {
    const content = fs.readFileSync(csvPath, 'utf-8')
    const rows = parseCsvVocabulary(content)

    if (rows.length === 0) {
      throw new Error(
        'No valid rows in CSV. Use two columns: term + meaning (or Term,Definition / front,back).',
      )
    }

    const deck = db.createDeck(deckName, description, topicId)
    db.addEntriesBatch(deck.id, rows)
    const stats = db.deckStats(deck.id)
    return { deck, count: stats.total }
  })

  ipcMain.handle('deck:setCover', (_e, deckId: string, sourcePath: string) =>
    db.saveCoverFromFile(deckId, sourcePath),
  )

  ipcMain.handle('app:getVersion', () => app.getVersion())

  ipcMain.handle('media:toDataUrl', (_e, filePath: string) => {
    const mediaRoot = path.resolve(path.join(app.getPath('userData'), 'media'))
    const resolved = path.resolve(filePath)
    const rel = path.relative(mediaRoot, resolved)
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null
    if (!fs.existsSync(resolved)) return null
    const buf = fs.readFileSync(resolved)
    const ext = path.extname(resolved).toLowerCase()
    const mime =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg'
    return `data:${mime};base64,${buf.toString('base64')}`
  })

  ipcMain.handle('media:fileToDataUrl', (_e, filePath: string) => {
    const resolved = path.resolve(filePath)
    if (!fs.existsSync(resolved)) return null
    const ext = path.extname(resolved).toLowerCase()
    if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) return null
    const buf = fs.readFileSync(resolved)
    const mime =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg'
    return `data:${mime};base64,${buf.toString('base64')}`
  })

  ipcMain.handle('presentation:open', (_e, session: PresentationSession) => {
    presentationSession = session
    if (presentationWindow) {
      presentationWindow.webContents.send('presentation:updated', presentationSession)
      presentationWindow.focus()
      return
    }
    createPresentationWindow()
  })

  ipcMain.handle('presentation:getSession', () => presentationSession)

  ipcMain.handle('presentation:update', (_e, patch: Partial<PresentationSession>) => {
    if (!presentationWindow || !presentationSession) return false
    presentationSession = { ...presentationSession, ...patch }
    presentationWindow.webContents.send('presentation:updated', presentationSession)
    return true
  })

  ipcMain.handle('presentation:close', () => {
    presentationWindow?.close()
  })

  const dragState = new WeakMap<BrowserWindow, { ox: number; oy: number; width: number; height: number }>()

  ipcMain.on('window:dragStart', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender) ?? presentationWindow
    if (!win) return
    const b = win.getBounds()
    const c = screen.getCursorScreenPoint()
    dragState.set(win, {
      ox: c.x - b.x,
      oy: c.y - b.y,
      width: b.width,
      height: b.height,
    })
  })

  ipcMain.on('window:dragTo', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender) ?? presentationWindow
    if (!win) return
    const d = dragState.get(win)
    if (!d) return
    const c = screen.getCursorScreenPoint()
    // Position only ? size is locked from dragStart
    win.setBounds(
      {
        x: Math.round(c.x - d.ox),
        y: Math.round(c.y - d.oy),
        width: d.width,
        height: d.height,
      },
      false,
    )
  })

  ipcMain.on('window:dragEnd', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender) ?? presentationWindow
    if (win) dragState.delete(win)
  })

  ipcMain.on('window:resizeBy', (e, edge: string, dx: number, dy: number) => {
    const win = BrowserWindow.fromWebContents(e.sender) ?? presentationWindow
    if (!win) return
    const b = win.getBounds()
    const min = Math.round(420 * 0.7)
    let delta = 0
    if (edge === 'e' || edge === 'w') {
      delta = edge === 'e' ? dx : -dx
    } else if (edge === 'n' || edge === 's') {
      delta = edge === 's' ? dy : -dy
    } else {
      const ddx = edge.includes('e') ? dx : -dx
      const ddy = edge.includes('s') ? dy : -dy
      delta = Math.abs(ddx) >= Math.abs(ddy) ? ddx : ddy
    }
    const next = Math.max(min, Math.round(b.width + delta))
    let x = b.x
    let y = b.y
    if (edge.includes('w')) x = b.x + b.width - next
    if (edge.includes('n')) y = b.y + b.height - next
    win.setBounds({ x: Math.round(x), y: Math.round(y), width: next, height: next }, false)
  })
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null)
  try {
    registerAppProtocol()
    // Paint UI shell immediately while SQLite/WASM initializes
    createMainWindow()
    db = await createDatabaseService()
    registerIpc()
    mainWindow?.webContents.send('app:ready')
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    dialog.showErrorBox('LearnFlip', `Failed to start:\n${message}`)
    app.quit()
    return
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
})

app.on('window-all-closed', () => {
  db?.close()
  if (process.platform !== 'darwin') app.quit()
})
