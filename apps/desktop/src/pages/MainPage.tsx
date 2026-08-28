import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { buildPlaylist, shufflePlaylist } from '@learnflip/core'
import type { RunMode, PresentationTheme } from '../api-types'
import type { EntryRow, DeckWithStats, TopicRow } from '../types'
import AddDeckModal from '../components/AddDeckModal'
import DeckEditorModal from '../components/DeckEditorModal'
import { PlayIcon } from '../components/Icons'
import CoverThumb from '../components/CoverThumb'
import { applyUiTheme, DEFAULT_PRESENTATION_MEANING_COLOR, DEFAULT_PRESENTATION_TERM_COLOR } from '../theme'

const INTERVAL_PRESETS = [0.5, 1, 2, 3, 5, 10, 30]

export default function MainPage() {
  const { t, i18n } = useTranslation()
  const api = window.learnflip

  const [decks, setDecks] = useState<DeckWithStats[]>([])
  const [topics, setTopics] = useState<TopicRow[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [intervalSec, setIntervalSec] = useState(3)
  const [customInterval, setCustomInterval] = useState('3')
  const [showIntervalSettings, setShowIntervalSettings] = useState(false)
  const [runMode, setRunMode] = useState<RunMode>('forward')
  const [presentationTheme, setPresentationTheme] = useState<PresentationTheme>('light')
  const [termColor, setTermColor] = useState(DEFAULT_PRESENTATION_TERM_COLOR)
  const [meaningColor, setMeaningColor] = useState(DEFAULT_PRESENTATION_MEANING_COLOR)
  const [alwaysOnTop, setAlwaysOnTop] = useState(false)
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState<EntryRow[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [editDeckId, setEditDeckId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [editEntryId, setEditEntryId] = useState<string | null>(null)
  const [newTopicName, setNewTopicName] = useState('')
  const [showNewTopic, setShowNewTopic] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    if (!window.learnflip) return
    const [list, topicList] = await Promise.all([api.decks.list(), api.topics.list()])
    setDecks(list)
    setTopics(topicList)
    const settings = await api.settings.getAll()
    const sec = settings.intervalMs / 1000
    setIntervalSec(sec)
    setCustomInterval(String(sec))
    setRunMode(settings.runMode ?? 'forward')
    setPresentationTheme(settings.presentationTheme ?? 'light')
    setTermColor(settings.presentationTermColor ?? DEFAULT_PRESENTATION_TERM_COLOR)
    setMeaningColor(settings.presentationMeaningColor ?? DEFAULT_PRESENTATION_MEANING_COLOR)
    setAlwaysOnTop(settings.presentationAlwaysOnTop ?? false)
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

  const toggleTopicSelect = (deckIds: string[]) => {
    setSelected((prev) => {
      const allSelected = deckIds.length > 0 && deckIds.every((id) => prev.has(id))
      const next = new Set(prev)
      if (allSelected) deckIds.forEach((id) => next.delete(id))
      else deckIds.forEach((id) => next.add(id))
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

  const changeRunMode = async (mode: RunMode) => {
    setRunMode(mode)
    await api.settings.set('runMode', mode)
  }

  const changePresentationTheme = async (next: PresentationTheme) => {
    setPresentationTheme(next)
    await api.settings.set('presentationTheme', next)
  }

  const changeTermColor = async (color: string) => {
    setTermColor(color)
    await api.settings.set('presentationTermColor', color)
  }

  const changeMeaningColor = async (color: string) => {
    setMeaningColor(color)
    await api.settings.set('presentationMeaningColor', color)
  }

  const changeAlwaysOnTop = async (checked: boolean) => {
    setAlwaysOnTop(checked)
    await api.settings.set('presentationAlwaysOnTop', checked)
  }

  const saveInterval = async (sec: number) => {
    const clamped = Math.min(60, Math.max(0.5, sec))
    setIntervalSec(clamped)
    setCustomInterval(String(clamped))
    const ms = Math.round(clamped * 1000)
    await api.settings.set('intervalMs', ms)
    await api.presentation.update({ intervalMs: ms })
  }

  const applyCustomInterval = () => {
    const parsed = Number(customInterval.replace(',', '.'))
    if (!Number.isFinite(parsed)) return
    void saveInterval(parsed)
  }

  const buildCards = (deckIds: string[], mode: RunMode) => {
    return async () => {
      const allEntries: EntryRow[] = []
      for (const id of deckIds) {
        const rows = await api.entries.list(id)
        allEntries.push(...rows)
      }
      let cards = buildPlaylist(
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
      if (mode === 'random') cards = shufflePlaylist(cards)
      return cards
    }
  }

  const syncRunningContent = async () => {
    const deckIds = decks.filter((d) => selected.has(d.id)).map((d) => d.id)
    if (deckIds.length === 0) return
    const cards = await buildCards(deckIds, 'forward')()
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

    const cards = await buildCards(deckIds, runMode)()
    if (cards.length === 0) {
      setError(t('app.noVisible'))
      return
    }

    await api.presentation.open({
      cards,
      intervalMs: Math.round(intervalSec * 1000),
      deckOrder: deckIds,
      runMode,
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

  const createTopic = async () => {
    const name = newTopicName.trim()
    if (!name) return
    await api.topics.create(name)
    setNewTopicName('')
    setShowNewTopic(false)
    await load()
  }

  const deleteTopic = async (id: string) => {
    if (!confirm(t('app.deleteTopicConfirm'))) return
    await api.topics.delete(id)
    await load()
  }

  const deckSections = useMemo(() => {
    const byTopic = new Map<string | null, DeckWithStats[]>()
    for (const deck of decks) {
      const key = deck.topic_id ?? null
      const list = byTopic.get(key) ?? []
      list.push(deck)
      byTopic.set(key, list)
    }

    const sections: { topicId: string | null; topicName: string; decks: DeckWithStats[] }[] = []
    for (const topic of topics) {
      const list = byTopic.get(topic.id) ?? []
      if (list.length > 0) {
        sections.push({ topicId: topic.id, topicName: topic.name, decks: list })
      }
      byTopic.delete(topic.id)
    }
    const uncategorized = byTopic.get(null) ?? []
    if (uncategorized.length > 0) {
      sections.push({ topicId: null, topicName: t('app.uncategorized'), decks: uncategorized })
    }
    return sections
  }, [decks, topics, t])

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

        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-gray-700">{t('app.files')}</h2>
          <button
            type="button"
            className="text-sm px-3 py-1.5 rounded-lg border hover:bg-gray-50"
            onClick={() => setShowNewTopic((v) => !v)}
          >
            + {t('app.addTopic')}
          </button>
        </div>

        {showNewTopic && (
          <div className="flex gap-2">
            <input
              className="flex-1 border rounded-lg px-3 py-2 text-sm"
              placeholder={t('app.topicName')}
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void createTopic()
              }}
            />
            <button
              type="button"
              className="px-4 py-2 rounded-lg bg-primary text-white text-sm"
              onClick={() => void createTopic()}
            >
              {t('app.save')}
            </button>
          </div>
        )}

        <section className="space-y-4">
          {decks.length === 0 ? (
            <p className="text-gray-500 text-sm">{t('app.noDecks')}</p>
          ) : (
            deckSections.map((section) => {
              const deckIds = section.decks.map((d) => d.id)
              const allSelected = deckIds.length > 0 && deckIds.every((id) => selected.has(id))
              const someSelected = deckIds.some((id) => selected.has(id))
              return (
                <div key={section.topicId ?? 'uncategorized'} className="space-y-2">
                  <div className="flex items-center gap-2 px-1">
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-primary"
                      checked={allSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = !allSelected && someSelected
                      }}
                      onChange={() => toggleTopicSelect(deckIds)}
                      aria-label={t('app.selectTopic', { name: section.topicName })}
                    />
                    <span className="text-sm font-semibold text-gray-800 flex-1">{section.topicName}</span>
                    {section.topicId && (
                      <button
                        type="button"
                        className="text-xs text-red-600 hover:underline"
                        onClick={() => void deleteTopic(section.topicId!)}
                      >
                        {t('app.delete')}
                      </button>
                    )}
                  </div>
                  {section.decks.map((deck) => (
                    <DeckRow
                      key={deck.id}
                      deck={deck}
                      checked={selected.has(deck.id)}
                      onToggle={() => toggleSelect(deck.id)}
                      onEdit={() => setEditDeckId(deck.id)}
                      onDelete={() => void deleteDeck(deck.id)}
                      t={t}
                    />
                  ))}
                </div>
              )
            })
          )}
        </section>

        <button
          type="button"
          className="w-full border-2 border-dashed border-gray-300 rounded-xl py-3 text-sm font-medium text-gray-600 hover:border-primary hover:text-primary"
          onClick={() => setShowAdd(true)}
        >
          + {t('app.addFile')}
        </button>

        <section className="bg-white border rounded-xl p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('app.runMode')}</label>
            <div className="flex gap-2">
              <button
                type="button"
                className={`flex-1 py-2 rounded-lg text-sm border ${runMode === 'forward' ? 'bg-primary text-white border-primary' : 'hover:bg-gray-50'}`}
                onClick={() => void changeRunMode('forward')}
              >
                {t('app.runForward')}
              </button>
              <button
                type="button"
                className={`flex-1 py-2 rounded-lg text-sm border ${runMode === 'random' ? 'bg-primary text-white border-primary' : 'hover:bg-gray-50'}`}
                onClick={() => void changeRunMode('random')}
              >
                {t('app.runRandom')}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('app.presentationTheme')}</label>
            <select
              className="w-full border rounded-lg px-3 py-2 text-sm"
              value={presentationTheme}
              onChange={(e) => void changePresentationTheme(e.target.value as PresentationTheme)}
            >
              <option value="light">{t('app.themeWhite')}</option>
              <option value="dark">{t('app.themeDark')}</option>
              <option value="transparent">{t('app.themeTransparent')}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('app.textColors')}</label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center gap-2 text-sm">
                <span className="text-gray-600 shrink-0">{t('app.termColor')}</span>
                <input
                  type="color"
                  value={termColor}
                  onChange={(e) => void changeTermColor(e.target.value)}
                  className="w-10 h-8 rounded border cursor-pointer"
                  aria-label={t('app.termColor')}
                />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <span className="text-gray-600 shrink-0">{t('app.meaningColor')}</span>
                <input
                  type="color"
                  value={meaningColor}
                  onChange={(e) => void changeMeaningColor(e.target.value)}
                  className="w-10 h-8 rounded border cursor-pointer"
                  aria-label={t('app.meaningColor')}
                />
              </label>
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 accent-primary"
              checked={alwaysOnTop}
              onChange={(e) => void changeAlwaysOnTop(e.target.checked)}
            />
            <span className="text-sm text-gray-700">{t('app.alwaysOnTop')}</span>
          </label>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">
                {t('app.interval')}: {intervalSec}s
              </label>
              <button
                type="button"
                className="text-sm text-primary hover:underline"
                onClick={() => setShowIntervalSettings((v) => !v)}
                aria-expanded={showIntervalSettings}
              >
                {t('app.intervalSettings')}
              </button>
            </div>
            <input
              type="range"
              min={0.5}
              max={60}
              step={0.5}
              value={intervalSec}
              onChange={(e) => void saveInterval(Number(e.target.value))}
              className="w-full"
            />
            {showIntervalSettings && (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {INTERVAL_PRESETS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      className={`px-3 py-1 rounded-full text-sm border ${intervalSec === sec ? 'bg-primary text-white border-primary' : 'hover:bg-gray-50'}`}
                      onClick={() => void saveInterval(sec)}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
                <div className="flex gap-2 items-end">
                  <label className="flex-1 text-sm">
                    <span className="block text-gray-600 mb-1">{t('app.customInterval')}</span>
                    <input
                      type="number"
                      min={0.5}
                      max={60}
                      step={0.1}
                      className="w-full border rounded-lg px-3 py-2"
                      value={customInterval}
                      onChange={(e) => setCustomInterval(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') applyCustomInterval()
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="px-4 py-2 rounded-lg bg-gray-900 text-white text-sm"
                    onClick={applyCustomInterval}
                  >
                    {t('app.apply')}
                  </button>
                </div>
              </div>
            )}
          </div>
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
          topics={topics}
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
          topics={topics}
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
  t: (k: string, opts?: Record<string, string>) => string
}) {
  return (
    <div className="flex items-center gap-3 bg-white border rounded-xl p-3 hover:shadow-sm ml-4">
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
