import initSqlJs, { type Database as SqlDatabase, type SqlValue } from 'sql.js'
import fs from 'fs'
import path from 'path'
import { app } from 'electron'
import { fileURLToPath } from 'url'
import { v4 as uuidv4 } from 'uuid'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export interface DeckRow {
  id: string
  name: string
  description: string | null
  cover_path: string | null
  created_at: string
  updated_at: string
}

export interface EntryRow {
  id: string
  deck_id: string
  term: string
  meaning: string
  visible: number
  sort_order: number
  created_at: string
  updated_at: string
}

class SqliteDb {
  constructor(
    private db: SqlDatabase,
    private dbPath: string,
  ) {}

  exec(sql: string) {
    this.db.exec(sql)
    this.persist()
  }

  run(sql: string, params: SqlValue[] = []) {
    this.db.run(sql, params)
  }

  persist() {
    fs.writeFileSync(this.dbPath, Buffer.from(this.db.export()))
  }

  prepare(sql: string) {
    return {
      get: (...params: SqlValue[]) => {
        const stmt = this.db.prepare(sql)
        try {
          if (params.length) stmt.bind(params)
          if (stmt.step()) return stmt.getAsObject() as Record<string, SqlValue>
          return undefined
        } finally {
          stmt.free()
        }
      },
      all: (...params: SqlValue[]) => {
        const stmt = this.db.prepare(sql)
        const rows: Record<string, SqlValue>[] = []
        try {
          if (params.length) stmt.bind(params)
          while (stmt.step()) rows.push(stmt.getAsObject() as Record<string, SqlValue>)
          return rows
        } finally {
          stmt.free()
        }
      },
      run: (...params: SqlValue[]) => {
        this.db.run(sql, params)
      },
    }
  }

  close() {
    this.persist()
    this.db.close()
  }
}

export class DatabaseService {
  private db: SqliteDb
  readonly mediaDir: string

  private constructor(db: SqliteDb, mediaDir: string) {
    this.db = db
    this.mediaDir = mediaDir
  }

  static async create(): Promise<DatabaseService> {
    const userData = app.getPath('userData')
    const dbPath = path.join(userData, 'learnflip.db')
    const mediaDir = path.join(userData, 'media')
    fs.mkdirSync(mediaDir, { recursive: true })

    const wasmPath = app.isPackaged
      ? path.join(process.resourcesPath, 'app.asar.unpacked', 'dist-electron', 'sql-wasm.wasm')
      : path.join(__dirname, 'sql-wasm.wasm')
    const SQL = await initSqlJs({ locateFile: () => wasmPath })
    const raw = fs.existsSync(dbPath)
      ? new SQL.Database(new Uint8Array(fs.readFileSync(dbPath)))
      : new SQL.Database()

    const sqlite = new SqliteDb(raw, dbPath)
    const service = new DatabaseService(sqlite, mediaDir)
    service.initSchema()
    return service
  }

  private flush() {
    this.db.persist()
  }

  private initSchema() {
    this.db.run('PRAGMA foreign_keys = ON')
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS decks (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        cover_path TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS entries (
        id TEXT PRIMARY KEY,
        deck_id TEXT NOT NULL,
        term TEXT NOT NULL,
        meaning TEXT NOT NULL,
        visible INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (deck_id) REFERENCES decks(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE INDEX IF NOT EXISTS idx_entries_deck ON entries(deck_id);
      CREATE INDEX IF NOT EXISTS idx_entries_visible ON entries(visible);
    `)
    this.ensureFts()
  }

  private ensureFts() {
    const exists = this.db
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='entries_fts'`)
      .get()
    if (!exists) {
      this.db.exec(`
        CREATE VIRTUAL TABLE entries_fts USING fts5(
          term, meaning, entry_id UNINDEXED, deck_id UNINDEXED
        );
      `)
      const all = this.db.prepare('SELECT id, deck_id, term, meaning FROM entries').all() as {
        id: string
        deck_id: string
        term: string
        meaning: string
      }[]
      for (const r of all) {
        this.db
          .prepare('INSERT INTO entries_fts(term, meaning, entry_id, deck_id) VALUES (?, ?, ?, ?)')
          .run(r.term, r.meaning, r.id, r.deck_id)
      }
      this.flush()
    }
  }

  private syncFts(entryId: string, deckId: string, term: string, meaning: string) {
    this.db.prepare('DELETE FROM entries_fts WHERE entry_id = ?').run(entryId)
    this.db
      .prepare('INSERT INTO entries_fts(term, meaning, entry_id, deck_id) VALUES (?, ?, ?, ?)')
      .run(term, meaning, entryId, deckId)
  }

  getSetting<T>(key: string, fallback: T): T {
    const row = this.db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as
      | { value: string }
      | undefined
    if (!row) return fallback
    try {
      return JSON.parse(row.value) as T
    } catch {
      return fallback
    }
  }

  setSetting(key: string, value: unknown) {
    this.db
      .prepare(
        `INSERT INTO settings(key, value, updated_at) VALUES (?, ?, datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
      )
      .run(key, JSON.stringify(value))
    this.flush()
  }

  listDecks(): DeckRow[] {
    return this.db.prepare('SELECT * FROM decks ORDER BY updated_at DESC').all() as unknown as DeckRow[]
  }

  getDeck(id: string): DeckRow | undefined {
    return this.db.prepare('SELECT * FROM decks WHERE id = ?').get(id) as unknown as DeckRow | undefined
  }

  createDeck(name: string, description?: string): DeckRow {
    const id = uuidv4()
    this.db
      .prepare('INSERT INTO decks(id, name, description) VALUES (?, ?, ?)')
      .run(id, name, description ?? null)
    this.flush()
    return this.getDeck(id)!
  }

  updateDeck(id: string, patch: { name?: string; description?: string; cover_path?: string | null }) {
    const sets: string[] = []
    const vals: SqlValue[] = []
    if (patch.name !== undefined) {
      sets.push('name = ?')
      vals.push(patch.name)
    }
    if (patch.description !== undefined) {
      sets.push('description = ?')
      vals.push(patch.description)
    }
    if (patch.cover_path !== undefined) {
      sets.push('cover_path = ?')
      vals.push(patch.cover_path)
    }
    if (sets.length === 0) return
    sets.push("updated_at = datetime('now')")
    vals.push(id)
    this.db.prepare(`UPDATE decks SET ${sets.join(', ')} WHERE id = ?`).run(...vals)
    this.flush()
  }

  deleteDeck(id: string) {
    const deck = this.getDeck(id)
    this.db.prepare('DELETE FROM decks WHERE id = ?').run(id)
    if (deck?.cover_path && fs.existsSync(deck.cover_path)) {
      fs.unlinkSync(deck.cover_path)
    }
    const dir = path.join(this.mediaDir, id)
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true })
    this.flush()
  }

  listEntries(deckId: string): EntryRow[] {
    return this.db
      .prepare(
        'SELECT * FROM entries WHERE deck_id = ? ORDER BY sort_order ASC, created_at ASC',
      )
      .all(deckId) as unknown as EntryRow[]
  }

  addEntry(deckId: string, term: string, meaning: string, sortOrder?: number): EntryRow {
    const id = uuidv4()
    const order =
      sortOrder ??
      Number(
        (
          this.db
            .prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM entries WHERE deck_id = ?')
            .get(deckId) as { n: number }
        ).n,
      )
    this.db
      .prepare(
        'INSERT INTO entries(id, deck_id, term, meaning, sort_order) VALUES (?, ?, ?, ?, ?)',
      )
      .run(id, deckId, term.trim(), meaning.trim(), order)
    this.syncFts(id, deckId, term.trim(), meaning.trim())
    this.touchDeck(deckId)
    this.flush()
    return this.db.prepare('SELECT * FROM entries WHERE id = ?').get(id) as unknown as EntryRow
  }

  addEntriesBatch(deckId: string, rows: { term: string; meaning: string }[]) {
    let order = Number(
      (
        this.db
          .prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM entries WHERE deck_id = ?')
          .get(deckId) as { n: number }
      ).n,
    )
    for (const item of rows) {
      const term = item.term.trim()
      const meaning = item.meaning.trim()
      if (!term || !meaning) continue
      const id = uuidv4()
      this.db
        .prepare(
          'INSERT INTO entries(id, deck_id, term, meaning, sort_order) VALUES (?, ?, ?, ?, ?)',
        )
        .run(id, deckId, term, meaning, order++)
      this.syncFts(id, deckId, term, meaning)
    }
    this.touchDeck(deckId)
    this.flush()
  }

  updateEntry(id: string, patch: { term?: string; meaning?: string; visible?: boolean }) {
    const row = this.db.prepare('SELECT * FROM entries WHERE id = ?').get(id) as
      | EntryRow
      | undefined
    if (!row) return
    const term = patch.term ?? row.term
    const meaning = patch.meaning ?? row.meaning
    const visible = patch.visible !== undefined ? (patch.visible ? 1 : 0) : row.visible
    this.db
      .prepare(
        `UPDATE entries SET term = ?, meaning = ?, visible = ?, updated_at = datetime('now') WHERE id = ?`,
      )
      .run(term, meaning, visible, id)
    this.syncFts(id, row.deck_id, term, meaning)
    this.touchDeck(row.deck_id)
    this.flush()
  }

  deleteEntry(id: string) {
    const row = this.db.prepare('SELECT deck_id FROM entries WHERE id = ?').get(id) as
      | { deck_id: string }
      | undefined
    this.db.prepare('DELETE FROM entries WHERE id = ?').run(id)
    this.db.prepare('DELETE FROM entries_fts WHERE entry_id = ?').run(id)
    if (row) this.touchDeck(row.deck_id)
    this.flush()
  }

  searchEntries(query: string, deckIds?: string[], limit = 100): EntryRow[] {
    const q = query.trim()
    if (!q) return []
    const ftsQuery = q
      .split(/\s+/)
      .map((w) => `"${w.replace(/"/g, '""')}"*`)
      .join(' AND ')
    let sql = `
      SELECT e.* FROM entries_fts f
      JOIN entries e ON e.id = f.entry_id
      WHERE entries_fts MATCH ?
    `
    const params: SqlValue[] = [ftsQuery]
    if (deckIds && deckIds.length > 0) {
      sql += ` AND e.deck_id IN (${deckIds.map(() => '?').join(',')})`
      params.push(...deckIds)
    }
    sql += ' ORDER BY rank LIMIT ?'
    params.push(limit)
    try {
      return this.db.prepare(sql).all(...params) as unknown as EntryRow[]
    } catch {
      const like = `%${q}%`
      let fallback = `SELECT * FROM entries WHERE (term LIKE ? OR meaning LIKE ?)`
      const fp: SqlValue[] = [like, like]
      if (deckIds && deckIds.length > 0) {
        fallback += ` AND deck_id IN (${deckIds.map(() => '?').join(',')})`
        fp.push(...deckIds)
      }
      fallback += ' LIMIT ?'
      fp.push(limit)
      return this.db.prepare(fallback).all(...fp) as unknown as EntryRow[]
    }
  }

  deckStats(deckId: string) {
    const total = Number(
      (this.db.prepare('SELECT COUNT(*) AS c FROM entries WHERE deck_id = ?').get(deckId) as { c: number })
        .c,
    )
    const visible = Number(
      (
        this.db
          .prepare('SELECT COUNT(*) AS c FROM entries WHERE deck_id = ? AND visible = 1')
          .get(deckId) as { c: number }
      ).c,
    )
    return { total, visible }
  }

  saveCoverFromFile(deckId: string, sourcePath: string): string {
    const dir = path.join(this.mediaDir, deckId)
    fs.mkdirSync(dir, { recursive: true })
    const dest = path.join(dir, 'cover.jpg')
    fs.copyFileSync(sourcePath, dest)
    this.updateDeck(deckId, { cover_path: dest })
    return dest
  }

  private touchDeck(deckId: string) {
    this.db.prepare("UPDATE decks SET updated_at = datetime('now') WHERE id = ?").run(deckId)
  }

  close() {
    this.db.close()
  }
}

export const createDatabaseService = () => DatabaseService.create()
