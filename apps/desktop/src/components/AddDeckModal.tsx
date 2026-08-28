import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { TopicRow } from '../types'
import { CloseIcon } from './Icons'

type Tab = 'csv' | 'manual'

export default function AddDeckModal({
  topics,
  onClose,
  onSaved,
}: {
  topics: TopicRow[]
  onClose: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation()
  const api = window.learnflip
  const [tab, setTab] = useState<Tab>('csv')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [csvPath, setCsvPath] = useState<string | null>(null)
  const [coverPath, setCoverPath] = useState<string | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [rows, setRows] = useState([{ term: '', meaning: '' }])
  const [topicId, setTopicId] = useState<string>('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const pickCsv = async () => {
    const p = await api.dialog.openCsv()
    if (p) {
      setCsvPath(p)
      if (!name) setName(p.split(/[/\\]/).pop()?.replace(/\.csv$/i, '') ?? '')
    }
  }

  const pickCover = async () => {
    const p = await api.dialog.openImage()
    if (!p) return
    setCoverPath(p)
    const url = await api.media.fileToDataUrl(p)
    setCoverPreview(url)
  }

  const submit = async () => {
    setError('')
    if (!name.trim()) {
      setError('Name required')
      return
    }
    setBusy(true)
    try {
      let deckId = ''
      if (tab === 'csv') {
        if (!csvPath) {
          setError('Select CSV')
          return
        }
        const result = await api.import.csv(
          csvPath,
          name.trim(),
          description.trim() || undefined,
          topicId || null,
        )
        deckId = result.deck.id
      } else {
        const deck = await api.decks.create(name.trim(), description.trim() || undefined, topicId || null)
        deckId = deck.id
        for (const row of rows) {
          if (row.term.trim() && row.meaning.trim()) {
            await api.entries.add(deck.id, row.term.trim(), row.meaning.trim())
          }
        }
      }
      if (coverPath && deckId) {
        await api.decks.setCover(deckId, coverPath)
      }
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={t('app.addFile')} onClose={onClose}>
      <div className="flex gap-2 mb-4">
        <TabBtn active={tab === 'csv'} onClick={() => setTab('csv')}>
          {t('app.importCsv')}
        </TabBtn>
        <TabBtn active={tab === 'manual'} onClick={() => setTab('manual')}>
          {t('app.manual')}
        </TabBtn>
      </div>

      <Field label={t('app.deckName')}>
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>

      <Field label={t('app.description')}>
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>

      <Field label={t('app.topic')}>
        <select
          className="w-full border rounded-lg px-3 py-2 text-sm"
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
      </Field>

      <Field label={t('app.uploadCover')}>
        <div className="flex items-center gap-3">
          <div className="w-28 h-16 rounded-lg bg-gray-100 border overflow-hidden">
            {coverPreview ? (
              <img src={coverPreview} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                LF
              </div>
            )}
          </div>
          <button
            type="button"
            className="text-sm border rounded-lg px-3 py-1.5 hover:bg-gray-50"
            onClick={() => void pickCover()}
          >
            {t('app.uploadCover')}
          </button>
        </div>
      </Field>

      {tab === 'csv' ? (
        <button
          type="button"
          className="w-full border rounded-lg py-2 text-sm hover:bg-gray-50"
          onClick={() => void pickCsv()}
        >
          {csvPath ?? t('app.selectCsv')}
        </button>
      ) : (
        <div className="space-y-2 max-h-48 overflow-auto">
          {rows.map((row, i) => (
            <div key={i} className="flex gap-2">
              <input
                className="flex-1 border rounded px-2 py-1 text-sm"
                placeholder={t('app.term')}
                value={row.term}
                onChange={(e) => {
                  const next = [...rows]
                  next[i] = { ...next[i], term: e.target.value }
                  setRows(next)
                }}
              />
              <input
                className="flex-1 border rounded px-2 py-1 text-sm"
                placeholder={t('app.meaning')}
                value={row.meaning}
                onChange={(e) => {
                  const next = [...rows]
                  next[i] = { ...next[i], meaning: e.target.value }
                  setRows(next)
                }}
              />
            </div>
          ))}
          <button
            type="button"
            className="text-sm text-primary"
            onClick={() => setRows([...rows, { term: '', meaning: '' }])}
          >
            + {t('app.addRow')}
          </button>
        </div>
      )}

      {error && <p className="text-red-600 text-sm mt-2">{error}</p>}

      <div className="flex justify-end gap-2 mt-6">
        <button type="button" className="px-4 py-2 rounded-lg text-sm" onClick={onClose}>
          {t('app.cancel')}
        </button>
        <button
          type="button"
          disabled={busy}
          className="px-4 py-2 rounded-lg text-sm bg-primary text-white disabled:opacity-50"
          onClick={() => void submit()}
        >
          {t('app.save')}
        </button>
      </div>
    </Modal>
  )
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-xl max-h-[90vh] overflow-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-800 p-1"
            aria-label="Close"
          >
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block mb-3">
      <span className="text-sm font-medium text-gray-700">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  )
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className={`flex-1 py-2 text-sm rounded-lg border ${
        active ? 'bg-primary text-white border-primary' : 'bg-white text-gray-700'
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
