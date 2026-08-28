import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { DeckRow, EntryRow, DeckWithStats, TopicRow } from '../types'
import InlineText from './InlineText'
import CoverThumb from './CoverThumb'
import { EyeOpenIcon, EyeClosedIcon, CloseIcon } from './Icons'

export default function DeckEditorModal({
  deckId,
  topics,
  scrollToEntryId,
  onClose,
  onSaved,
  onLiveChange,
}: {
  deckId: string
  topics: TopicRow[]
  scrollToEntryId?: string | null
  onClose: () => void
  onSaved: () => void
  onLiveChange?: () => void
}) {
  const { t } = useTranslation()
  const api = window.learnflip
  const [deck, setDeck] = useState<DeckRow | null>(null)
  const [entries, setEntries] = useState<EntryRow[]>([])
  const [name, setName] = useState('')
  const [topicId, setTopicId] = useState<string>('')
  const listRef = useRef<HTMLDivElement>(null)

  const load = async () => {
    const decks = (await api.decks.list()) as DeckWithStats[]
    const d = decks.find((x) => x.id === deckId)
    if (d) {
      setDeck(d)
      setName(d.name)
      setTopicId(d.topic_id ?? '')
    }
    const rows = await api.entries.list(deckId)
    setEntries(rows)
  }

  const notifyLive = () => {
    onLiveChange?.()
  }

  useEffect(() => {
    void load()
  }, [deckId])

  useEffect(() => {
    if (!scrollToEntryId || entries.length === 0) return
    const el = listRef.current?.querySelector(`[data-entry-id="${scrollToEntryId}"]`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [scrollToEntryId, entries])

  const saveMeta = async () => {
    await api.decks.update(deckId, { name: name.trim(), topic_id: topicId || null })
    onSaved()
  }

  const toggleEye = async (entry: EntryRow) => {
    await api.entries.toggleVisible(entry.id, entry.visible !== 1)
    await load()
    notifyLive()
  }

  const addRow = async () => {
    await api.entries.add(deckId, 'New', '...')
    await load()
    notifyLive()
  }

  const pickCover = async () => {
    const p = await api.dialog.openImage()
    if (p) {
      await api.decks.setCover(deckId, p)
      await load()
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl p-6 shadow-xl max-h-[90vh] overflow-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">{t('app.edit')}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-800 p-1"
            aria-label="Close"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="flex gap-4 mb-4">
          <div className="w-32 h-20 rounded-lg bg-gray-100 overflow-hidden">
            <CoverThumb key={deck?.cover_path ?? 'empty'} path={deck?.cover_path ?? null} />
          </div>
          <button
            type="button"
            className="text-sm border rounded-lg px-3 py-1 self-start"
            onClick={() => void pickCover()}
          >
            {t('app.uploadCover')}
          </button>
        </div>

        <input
          className="w-full border rounded-lg px-3 py-2 mb-2 text-sm"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <select
          className="w-full border rounded-lg px-3 py-2 mb-4 text-sm"
          value={topicId}
          onChange={(e) => setTopicId(e.target.value)}
        >
          <option value="">{t('app.uncategorized')}</option>
          {topics.map((topic) => (
            <option key={topic.id} value={topic.id}>
              {topic.name}
            </option>
          ))}
        </select>

        <div className="border rounded-xl divide-y max-h-64 overflow-auto mb-4" ref={listRef}>
          {entries.map((entry) => (
            <div
              key={entry.id}
              data-entry-id={entry.id}
              className={`flex items-center gap-2 px-3 py-2 text-sm ${entry.id === scrollToEntryId ? 'bg-yellow-100' : ''}`}
            >
              <button
                type="button"
                className="w-8 h-8 flex items-center justify-center text-gray-600 hover:text-primary"
                onClick={() => void toggleEye(entry)}
                aria-label="toggle visibility"
              >
                {entry.visible === 1 ? <EyeOpenIcon /> : <EyeClosedIcon />}
              </button>
              <InlineText
                value={entry.term}
                onSave={async (v) => {
                  await api.entries.update(entry.id, { term: v })
                  await load()
                  notifyLive()
                }}
              />
              <span className="text-gray-300">|</span>
              <InlineText
                value={entry.meaning}
                onSave={async (v) => {
                  await api.entries.update(entry.id, { meaning: v })
                  await load()
                  notifyLive()
                }}
              />
              <button
                type="button"
                className="text-red-500 ml-auto"
                onClick={() =>
                  void api.entries.delete(entry.id).then(async () => {
                    await load()
                    notifyLive()
                  })
                }
              >
                {t('app.delete')}
              </button>
            </div>
          ))}
        </div>

        <button type="button" className="text-sm text-primary mb-4" onClick={() => void addRow()}>
          + {t('app.addRow')}
        </button>

        <div className="flex justify-end gap-2">
          <button type="button" className="px-4 py-2 rounded-lg text-sm" onClick={onClose}>
            {t('app.cancel')}
          </button>
          <button
            type="button"
            className="px-4 py-2 rounded-lg text-sm bg-primary text-white"
            onClick={() => void saveMeta()}
          >
            {t('app.save')}
          </button>
        </div>
      </div>
    </div>
  )
}
