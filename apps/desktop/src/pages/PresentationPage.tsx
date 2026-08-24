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
  const [flipKey, setFlipKey] = useState(0)
  const [editing, setEditing] = useState<'term' | 'meaning' | null>(null)
  const [draft, setDraft] = useState('')
  const wasRunningRef = useRef(false)

  useEffect(() => {
    const controller = controllerRef.current

    void api.presentation.getSession().then((session: Session | null) => {
      if (!session?.cards?.length) return
      controller.start(session.cards, session.intervalMs)
    })

    const offCard = controller.onCardChange((c) => {
      setCard({ ...c, entryId: c.entryId })
      setFlipKey((k) => k + 1)
    })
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
    if (!patch.term && !patch.meaning) {
      setEditing(null)
      return
    }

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
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void commitEdit()
    }
    if (e.key === 'Escape') cancelEdit()
  }

  if (!card) {
    return <div className="h-screen bg-gray-100" />
  }

  return (
    <div
      className="h-screen bg-gray-100 p-4 md:p-6 select-none cursor-pointer"
      onClick={handleAreaClick}
      role="presentation"
    >
      <div className="h-full bg-white rounded-[28px] border border-gray-200 shadow-sm p-4 md:p-5 flex flex-col gap-3">
        <Panel
          key={`term-${flipKey}`}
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
        <div className="h-1.5 rounded-full bg-gray-200 mx-2" />
        <Panel
          key={`meaning-${flipKey}`}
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
      ? 'bg-white border-primary text-gray-900'
      : 'bg-blue-50 border-primary text-blue-900'

  return (
    <div
      className={`calendar-flip flex-1 rounded-2xl border-[3px] ${base} flex items-center justify-center p-6 overflow-hidden`}
      onDoubleClick={onDoubleClick}
    >
      {editing ? (
        <textarea
          className="w-full h-full text-4xl md:text-6xl font-semibold text-center bg-transparent resize-none focus:outline-none"
          value={value}
          autoFocus
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
        />
      ) : (
        <FitText text={value} />
      )}
    </div>
  )
}

function FitText({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const el = ref.current
    const parent = el?.parentElement
    if (!el || !parent) return
    let size = Math.min(112, Math.floor(parent.clientHeight * 0.42))
    el.style.fontSize = `${size}px`
    while (
      size > 20 &&
      (el.scrollHeight > parent.clientHeight - 16 || el.scrollWidth > parent.clientWidth - 16)
    ) {
      size -= 2
      el.style.fontSize = `${size}px`
    }
  }, [text])

  return (
    <p
      ref={ref}
      className="font-semibold text-center leading-tight break-words max-w-full px-2"
    >
      {text}
    </p>
  )
}
