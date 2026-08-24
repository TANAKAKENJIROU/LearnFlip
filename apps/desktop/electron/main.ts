import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
} from 'electron'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import Papa from 'papaparse'
import { createDatabaseService, type DatabaseService } from './database.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

let mainWindow: BrowserWindow | null = null
let presentationWindow: BrowserWindow | null = null
let db: DatabaseService

export interface PresentationSession {
  cards: { entryId: string; term: string; meaning: string }[]
  intervalMs: number
  deckOrder: string[]
}

let presentationSession: PresentationSession | null = null

const isDev = !app.isPackaged

function getPreloadPath() {
  return path.join(__dirname, 'preload.js')
}

function getRendererUrl(hash = '') {
  if (isDev) return `http://127.0.0.1:5173/#${hash}`
  return `file://${path.join(__dirname, '../dist/index.html')}#${hash}`
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 640,
    title: 'LearnFlip',
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  mainWindow.loadURL(getRendererUrl('/'))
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

  presentationWindow = new BrowserWindow({
    width: 900,
    height: 700,
    minWidth: 480,
    minHeight: 400,
    title: 'LearnFlip',
    backgroundColor: '#F9FAFB',
    autoHideMenuBar: true,
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  presentationWindow.loadURL(getRendererUrl('/presentation'))
  presentationWindow.on('closed', () => {
    presentationWindow = null
    presentationSession = null
    mainWindow?.webContents.send('presentation:closed')
  })
}

function registerIpc() {
  ipcMain.handle('settings:getAll', () => ({
    uiLanguage: db.getSetting('uiLanguage', 'vi'),
    intervalMs: db.getSetting('intervalMs', 3000),
    flipAnimation: db.getSetting('flipAnimation', true),
    presentationFontScale: db.getSetting('presentationFontScale', 1),
    showProgressInPresentation: db.getSetting('showProgressInPresentation', false),
  }))

  ipcMain.handle('settings:set', (_e, key: string, value: unknown) => {
    db.setSetting(key, value)
  })

  ipcMain.handle('decks:list', () => {
    return db.listDecks().map((d) => {
      const stats = db.deckStats(d.id)
      return { ...d, entryCount: stats.total, visibleCount: stats.visible }
    })
  })

  ipcMain.handle('decks:create', (_e, name: string, description?: string) => {
    return db.createDeck(name, description)
  })

  ipcMain.handle('decks:update', (_e, id: string, patch: Record<string, unknown>) => {
    db.updateDeck(id, patch as { name?: string; description?: string; cover_path?: string | null })
  })

  ipcMain.handle('decks:delete', (_e, id: string) => {
    db.deleteDeck(id)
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

  ipcMain.handle('import:csv', (_e, csvPath: string, deckName: string, description?: string) => {
    const content = fs.readFileSync(csvPath, 'utf-8')
    const parsed = Papa.parse<{ term?: string; meaning?: string; front?: string; back?: string }>(
      content,
      { header: true, skipEmptyLines: true },
    )
    const rows = parsed.data
      .map((r) => ({
        term: (r.term ?? r.front ?? '').trim(),
        meaning: (r.meaning ?? r.back ?? '').trim(),
      }))
      .filter((r) => r.term && r.meaning)

    if (rows.length === 0) throw new Error('No valid rows in CSV')

    const deck = db.createDeck(deckName, description)
    db.addEntriesBatch(deck.id, rows)
    const stats = db.deckStats(deck.id)
    return { deck, count: stats.total }
  })

  ipcMain.handle('deck:setCover', (_e, deckId: string, sourcePath: string) =>
    db.saveCoverFromFile(deckId, sourcePath),
  )

  ipcMain.handle('app:getVersion', () => app.getVersion())

  ipcMain.handle('presentation:open', (_e, session: PresentationSession) => {
    presentationSession = session
    createPresentationWindow()
  })

  ipcMain.handle('presentation:getSession', () => presentationSession)

  ipcMain.handle('presentation:close', () => {
    presentationWindow?.close()
  })
}

app.whenReady().then(async () => {
  db = await createDatabaseService()
  registerIpc()
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
})

app.on('window-all-closed', () => {
  db?.close()
  if (process.platform !== 'darwin') app.quit()
})
