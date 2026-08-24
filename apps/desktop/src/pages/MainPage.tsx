import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { buildPlaylist } from '@learnflip/core'
import type { EntryRow, DeckWithStats } from '../types'
import AddDeckModal from '../components/AddDeckModal'
import DeckEditorModal from '../components/DeckEditorModal'
import InlineText from '../components/InlineText'
import { PlayIcon } from '../components/Icons'
import CoverThumb from '../components/CoverThumb'
import { applyUiTheme } from '../theme'

export default function MainPage() {
  const { t, i18n } = useTranslation()
  const api = window.learnflip

  const [decks, setDecks] = useState<DeckWithStats[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [intervalSec, setIntervalSec] = useState(3)
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState<EntryRow[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [editDeckId, setEditDeckId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [editEntryId, setEditEntryId] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    if (!window.learnflip) return
    const list = await api.decks.list()
    setDecks(list)
    const settings = await api.settings.getAll()
    setIntervalSec(settings.intervalMs / 1000)
    const nextTheme = settings.uiTheme === 'dark' ? 'dark' : 'light'
    setTheme(nextTheme)
    applyUiTheme(nextTheme)
    await i18n.changeLanguage(settings.uiLanguage)
  }

  useEffect(() => {
    if (!window.learnflip) return
    const boot = async () => {
      for (let i = 0; i < 50; i++) {
        try {
          await load()
          return
        } catch {
          await new Promise((r) => setTimeout(r, 40))
        }
      }
    }
    void boot()
    const offReady = api.app.onReady(() => void load())
    const offClosed = api.presentation.onClosed(() => void load())
    return () => {
      offReady()
      offClosed()
    }
  }, [])

  useEffect(() => {
    const q = search.trim()
    if (!q) {
      setSearchResults([])
      return
    }
    const timer = setTimeout(() => {
      void api.search.query(q).then(setSearchResults)
    }, 200)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const changeLanguage = async (lang: string) => {
    await i18n.changeLanguage(lang)
    await api.settings.set('uiLanguage', lang)
  }

  const changeTheme = async (next: 'light' | 'dark') => {
    setTheme(next)
    applyUiTheme(next)
    await api.settings.set('uiTheme', next)
  }

  const saveInterval = async (sec: number) => {
    setIntervalSec(sec)
    const ms = Math.round(sec * 1000)
    await api.settings.set('intervalMs', ms)
    await api.presentation.update({ intervalMs: ms })
  }

  const syncRunningContent = async () => {
    const deckIds = decks.filter((d) => selected.has(d.id)).map((d) => d.id)
    if (deckIds.length === 0) return

    const allEntries: EntryRow[] = []
    for (const id of deckIds) {
      const rows = await api.entries.list(id)
      allEntries.push(...rows)
    }

    const cards = buildPlaylist(
      allEntries.map((e) => ({
        id: e.id,
        deckId: e.deck_id,
        term: e.term,
        meaning: e.meaning,
        visible: e.visible === 1,
        order: e.sort_order,
        updatedAt: new Date(e.updated_at),
      })),
      deckIds,
    )
    if (cards.length === 0) return
    await api.presentation.update({ cards, deckOrder: deckIds })
  }

  const run = async () => {
    setError('')
    const deckIds = decks.filter((d) => selected.has(d.id)).map((d) => d.id)
    if (deckIds.length === 0) {
      setError(t('app.selectDeck'))
      return
    }

    const allEntries: EntryRow[] = []
    for (const id of deckIds) {
      const rows = await api.entries.list(id)
      allEntries.push(...rows)
    }

    const cards = buildPlaylist(
      allEntries.map((e) => ({
        id: e.id,
        deckId: e.deck_id,
        term: e.term,
        meaning: e.meaning,
        visible: e.visible === 1,
        order: e.sort_order,
        updatedAt: new Date(e.updated_at),
      })),
      deckIds,
    )

    if (cards.length === 0) {
      setError(t('app.noVisible'))
      return
    }

    await api.presentation.open({
      cards,
      intervalMs: Math.round(intervalSec * 1000),
      deckOrder: deckIds,
    })
  }

  const deleteDeck = async (id: string) => {
    if (!confirm(t('app.deleteDeckConfirm'))) return
    await api.decks.delete(id)
    setSelected((s) => {
      const n = new Set(s)
      n.delete(id)
      return n
    })
    await load()
  }

  const filteredDecks = useMemo(() => decks, [decks])

  return (
    <div className="min-h-full flex flex-col">
      <header className="flex items-center justify-between px-6 py-4 border-b bg-white">
        <h1 className="text-xl font-bold text-gray-900">{t('app.name')}</h1>
        <div className="flex items-center gap-2">
          <select
            className="border rounded-lg px-3 py-1.5 text-sm"
            value={theme}
            onChange={(e) => void changeTheme(e.target.value === 'dark' ? 'dark' : 'light')}
            aria-label={t('app.theme')}
          >
            <option value="light">{t('app.themeLight')}</option>
            <option value="dark">{t('app.themeDark')}</option>
          </select>
          <select
            className="border rounded-lg px-3 py-1.5 text-sm"
            value={['vi', 'en', 'ja'].find((l) => i18n.language.startsWith(l)) ?? 'en'}
            onChange={(e) => void changeLanguage(e.target.value)}
            aria-label={t('app.language')}
          >
            <option value="vi">{t('app.langVi')}</option>
            <option value="en">{t('app.langEn')}</option>
            <option value="ja">{t('app.langJa')}</option>
          </select>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-6 space-y-6">
        <input
          ref={searchRef}
          type="search"
          className="w-full border rounded-xl px-4 py-3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-primary"
          placeholder={t('app.searchPlaceholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {searchResults.length > 0 && (
          <div className="border rounded-xl bg-white divide-y max-h-48 overflow-auto">
            {searchResults.map((row) => (
              <div
                key={row.id}
                className="px-4 py-2 text-sm flex gap-3 cursor-pointer hover:bg-gray-50"
                onDoubleClick={() => {
                  setEditDeckId(row.deck_id)
                  setEditEntryId(row.id)
                }}
              >
                <span className="truncate flex-1">{row.term}</span>
                <span className="text-gray-400">|</span>
                <span className="truncate flex-1">{row.meaning}</span>
              </div>
            ))}
          </div>
        )}

        <section className="space-y-2">
          {filteredDecks.length === 0 ? (
            <p className="text-gray-500 text-sm">{t('app.noDecks')}</p>
          ) : (
            filteredDecks.map((deck) => (
              <DeckRow
                key={deck.id}
                deck={deck}
                checked={selected.has(deck.id)}
                onToggle={() => toggleSelect(deck.id)}
                onEdit={() => setEditDeckId(deck.id)}
                onDelete={() => void deleteDeck(deck.id)}
                t={t}
              />
            ))
          )}
        </section>

        <button
          type="button"
          className="w-full border-2 border-dashed border-gray-300 rounded-xl py-3 text-sm font-medium text-gray-600 hover:border-primary hover:text-primary"
          onClick={() => setShowAdd(true)}
        >
          + {t('app.addFile')}
        </button>

        <section className="bg-white border rounded-xl p-4 space-y-3">
          <label className="block text-sm font-medium text-gray-700">
            {t('app.interval')}
          </label>
          <input
            type="range"
            min={0.5}
            max={60}
            step={0.5}
            value={intervalSec}
            onChange={(e) => void saveInterval(Number(e.target.value))}
            className="w-full"
          />
          <div className="text-sm text-gray-600">{intervalSec}s</div>
        </section>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button
          type="button"
          className="w-full bg-primary text-white rounded-xl py-4 text-lg font-semibold hover:bg-blue-700 disabled:opacity-40"
          disabled={selected.size === 0}
          onClick={() => void run()}
        >
          <span className="inline-flex items-center justify-center gap-2">
            <PlayIcon className="w-6 h-6" />
            {t('app.run')}
          </span>
        </button>
      </main>

      {showAdd && (
        <AddDeckModal
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false)
            void load()
          }}
        />
      )}

      {editDeckId && (
        <DeckEditorModal
          deckId={editDeckId}
          scrollToEntryId={editEntryId}
          onClose={() => {
            setEditDeckId(null)
            setEditEntryId(null)
          }}
          onLiveChange={() => void syncRunningContent()}
          onSaved={() => {
            setEditDeckId(null)
            setEditEntryId(null)
            void load().then(() => syncRunningContent())
          }}
        />
      )}
    </div>
  )
}

function DeckRow({
  deck,
  checked,
  onToggle,
  onEdit,
  onDelete,
  t,
}: {
  deck: DeckWithStats
  checked: boolean
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
  t: (k: string) => string
}) {
  return (
    <div className="flex items-center gap-3 bg-white border rounded-xl p-3 hover:shadow-sm">
      <input type="checkbox" checked={checked} onChange={onToggle} className="w-4 h-4 accent-primary" />
      <div className="w-16 h-10 rounded bg-gray-100 overflow-hidden flex-shrink-0">
        <CoverThumb key={deck.cover_path ?? 'empty'} path={deck.cover_path} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium truncate">{deck.name}</div>
        <div className="text-xs text-gray-500">
          {deck.entryCount} {t('app.words')} / {deck.visibleCount} {t('app.visible')}
        </div>
      </div>
      <button type="button" className="text-sm px-2 py-1 rounded hover:bg-gray-100" onClick={onEdit}>
        {t('app.edit')}
      </button>
      <button
        type="button"
        className="text-sm px-2 py-1 rounded text-red-600 hover:bg-red-50"
        onClick={onDelete}
      >
        {t('app.delete')}
      </button>
    </div>
  )
}
