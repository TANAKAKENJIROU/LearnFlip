import { useEffect, useRef, useState } from 'react'
import { PlaybackController } from '@learnflip/core'

interface Session {
  cards: { entryId: string; term: string; meaning: string }[]
  intervalMs: number
}

export default function PresentationPage() {
  const api = window.learnflip
  const controllerRef = useRef(new PlaybackController())
  const [card, setCard] = useState<{ entryId: string; term: string; meaning: string } | null>(
    null,
  )
  const [editing, setEditing] = useState<'term' | 'meaning' | null>(null)
  const [draft, setDraft] = useState('')
  const wasRunningRef = useRef(false)

  useEffect(() => {
    const controller = controllerRef.current

    void api.presentation.getSession().then((session: Session | null) => {
      if (!session?.cards?.length) return
      controller.start(session.cards, session.intervalMs)
    })

    const offCard = controller.onCardChange((c) => setCard({ ...c, entryId: c.entryId }))
    const offState = controller.onStateChange(() => {})

    return () => {
      offCard()
      offState()
      controller.stop()
    }
  }, [])

  const handleAreaClick = () => {
    if (editing) return
    controllerRef.current.toggle()
  }

  const startEdit = (field: 'term' | 'meaning') => {
    if (!card) return
    wasRunningRef.current = controllerRef.current.getState() === 'running'
    controllerRef.current.pause()
    setEditing(field)
    setDraft(field === 'term' ? card.term : card.meaning)
  }

  const commitEdit = async () => {
    if (!card || !editing) return
    const patch = editing === 'term' ? { term: draft.trim() } : { meaning: draft.trim() }
    if (!patch.term && !patch.meaning) return

    await api.entries.update(card.entryId, patch)
    controllerRef.current.updateCurrentCard(patch)
    setCard((c) => (c ? { ...c, ...patch } : c))
    setEditing(null)
    if (wasRunningRef.current) controllerRef.current.resume()
  }

  const cancelEdit = () => {
    setEditing(null)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') void commitEdit()
    if (e.key === 'Escape') cancelEdit()
  }

  if (!card) {
    return <div className="h-screen bg-gray-50" />
  }

  return (
    <div
      className="h-screen bg-gray-50 flex flex-col p-6 gap-4 select-none cursor-pointer"
      onClick={handleAreaClick}
      role="presentation"
    >
      <Panel
        value={editing === 'term' ? draft : card.term}
        editing={editing === 'term'}
        variant="top"
        onDoubleClick={(e) => {
          e.stopPropagation()
          startEdit('term')
        }}
        onChange={setDraft}
        onKeyDown={onKeyDown}
      />
      <Panel
        value={editing === 'meaning' ? draft : card.meaning}
        editing={editing === 'meaning'}
        variant="bottom"
        onDoubleClick={(e) => {
          e.stopPropagation()
          startEdit('meaning')
        }}
        onChange={setDraft}
        onKeyDown={onKeyDown}
      />
    </div>
  )
}

function Panel({
  value,
  editing,
  variant,
  onDoubleClick,
  onChange,
  onKeyDown,
}: {
  value: string
  editing: boolean
  variant: 'top' | 'bottom'
  onDoubleClick: (e: React.MouseEvent) => void
  onChange: (v: string) => void
  onKeyDown: (e: React.KeyboardEvent) => void
}) {
  const base =
    variant === 'top'
      ? 'bg-white border-gray-300 text-gray-900'
      : 'bg-blue-50 border-blue-300 text-blue-900'

  return (
    <div
      className={`flex-1 rounded-2xl border-2 ${base} flex items-center justify-center p-8`}
      onDoubleClick={onDoubleClick}
    >
      {editing ? (
        <textarea
          className="w-full h-full text-3xl md:text-4xl font-semibold text-center bg-transparent resize-none focus:outline-none"
          value={value}
          autoFocus
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
        />
      ) : (
        <p className="text-3xl md:text-5xl font-semibold text-center break-words max-w-full">
          {value}
        </p>
      )}
    </div>
  )
}
