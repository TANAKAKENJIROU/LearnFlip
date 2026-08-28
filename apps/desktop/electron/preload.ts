import { contextBridge, ipcRenderer } from 'electron'

const api = {
  settings: {
    getAll: () => ipcRenderer.invoke('settings:getAll'),
    set: (key: string, value: unknown) => ipcRenderer.invoke('settings:set', key, value),
    onChanged: (cb: (payload: { key: string; value: unknown }) => void) => {
      const handler = (_event: unknown, payload: { key: string; value: unknown }) => cb(payload)
      ipcRenderer.on('settings:changed', handler)
      return () => ipcRenderer.removeListener('settings:changed', handler)
    },
  },
  decks: {
    list: () => ipcRenderer.invoke('decks:list'),
    create: (name: string, description?: string, topicId?: string | null) =>
      ipcRenderer.invoke('decks:create', name, description, topicId),
    update: (id: string, patch: Record<string, unknown>) =>
      ipcRenderer.invoke('decks:update', id, patch),
    delete: (id: string) => ipcRenderer.invoke('decks:delete', id),
    setCover: (deckId: string, sourcePath: string) =>
      ipcRenderer.invoke('deck:setCover', deckId, sourcePath),
  },
  topics: {
    list: () => ipcRenderer.invoke('topics:list'),
    create: (name: string) => ipcRenderer.invoke('topics:create', name),
    update: (id: string, patch: Record<string, unknown>) =>
      ipcRenderer.invoke('topics:update', id, patch),
    delete: (id: string) => ipcRenderer.invoke('topics:delete', id),
  },
  entries: {
    list: (deckId: string) => ipcRenderer.invoke('entries:list', deckId),
    add: (deckId: string, term: string, meaning: string) =>
      ipcRenderer.invoke('entries:add', deckId, term, meaning),
    update: (id: string, patch: Record<string, unknown>) =>
      ipcRenderer.invoke('entries:update', id, patch),
    delete: (id: string) => ipcRenderer.invoke('entries:delete', id),
    toggleVisible: (id: string, visible: boolean) =>
      ipcRenderer.invoke('entries:toggleVisible', id, visible),
  },
  search: {
    query: (q: string, deckIds?: string[]) => ipcRenderer.invoke('search:query', q, deckIds),
  },
  dialog: {
    openCsv: () => ipcRenderer.invoke('dialog:openCsv'),
    openImage: () => ipcRenderer.invoke('dialog:openImage'),
  },
  import: {
    csv: (path: string, name: string, description?: string, topicId?: string | null) =>
      ipcRenderer.invoke('import:csv', path, name, description, topicId),
  },
  presentation: {
    open: (session: unknown) => ipcRenderer.invoke('presentation:open', session),
    getSession: () => ipcRenderer.invoke('presentation:getSession'),
    update: (patch: unknown) => ipcRenderer.invoke('presentation:update', patch),
    close: () => ipcRenderer.invoke('presentation:close'),
    onClosed: (cb: () => void) => {
      const handler = () => cb()
      ipcRenderer.on('presentation:closed', handler)
      return () => ipcRenderer.removeListener('presentation:closed', handler)
    },
    onUpdated: (cb: (session: unknown) => void) => {
      const handler = (_event: unknown, session: unknown) => cb(session)
      ipcRenderer.on('presentation:updated', handler)
      return () => ipcRenderer.removeListener('presentation:updated', handler)
    },
  },
  app: {
    getVersion: () => ipcRenderer.invoke('app:getVersion'),
    onReady: (cb: () => void) => {
      const handler = () => cb()
      ipcRenderer.on('app:ready', handler)
      return () => ipcRenderer.removeListener('app:ready', handler)
    },
  },
  window: {
    dragStart: () => ipcRenderer.send('window:dragStart'),
    dragTo: () => ipcRenderer.send('window:dragTo'),
    dragEnd: () => ipcRenderer.send('window:dragEnd'),
    resizeBy: (edge: string, dx: number, dy: number) => ipcRenderer.send('window:resizeBy', edge, dx, dy),
  },
  media: {
    toDataUrl: (filePath: string) => ipcRenderer.invoke('media:toDataUrl', filePath) as Promise<string | null>,
    fileToDataUrl: (filePath: string) =>
      ipcRenderer.invoke('media:fileToDataUrl', filePath) as Promise<string | null>,
  },
}

contextBridge.exposeInMainWorld('learnflip', api)

export type LearnFlipApi = typeof api
