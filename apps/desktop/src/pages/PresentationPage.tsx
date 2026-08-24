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
  const [flipping, setFlipping] = useState(false)
  const [editing, setEditing] = useState<'term' | 'meaning' | null>(null)
  const [draft, setDraft] = useState('')
  const wasRunningRef = useRef(false)
  const firstCardRef = useRef(true)

  useEffect(() => {
    document.documentElement.classList.add('presentation-mode')
    document.body.classList.add('presentation-mode')
    return () => {
      document.documentElement.classList.remove('presentation-mode')
      document.body.classList.remove('presentation-mode')
    }
  }, [])

  useEffect(() => {
    const controller = controllerRef.current

    void api.presentation.getSession().then((session: Session | null) => {
      if (!session?.cards?.length) return
      controller.start(session.cards, session.intervalMs)
    })

    const offCard = controller.onCardChange((c) => {
      if (firstCardRef.current) {
        firstCardRef.current = false
        setCard({ ...c, entryId: c.entryId })
        return
      }
      setFlipping(true)
      window.setTimeout(() => {
        setCard({ ...c, entryId: c.entryId })
        setFlipKey((k) => k + 1)
        setFlipping(false)
      }, 280)
    })
    const offState = controller.onStateChange(() => {})

    return () => {
      offCard()
      offState()
      controller.stop()
    }
  }, [])

  const handleAreaClick = () => {
    if (editing || flipping) return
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
    return <div className="h-screen bg-transparent" />
  }

  return (
    <div
      className="h-screen w-screen presentation-backdrop flex items-center justify-center p-5 md:p-8 select-none cursor-pointer"
      onClick={handleAreaClick}
      role="presentation"
    >
      <div className="calendar-book w-full max-w-3xl h-[min(92vh,820px)] flex flex-col">
        <PaperSheet
          key={`term-${flipKey}`}
          value={editing === 'term' ? draft : card.term}
          editing={editing === 'term'}
          variant="top"
          flipping={flipping}
          onDoubleClick={(e) => {
            e.stopPropagation()
            startEdit('term')
          }}
          onChange={setDraft}
          onKeyDown={onKeyDown}
        />

        <BinderRings />

        <PaperSheet
          key={`meaning-${flipKey}`}
          value={editing === 'meaning' ? draft : card.meaning}
          editing={editing === 'meaning'}
          variant="bottom"
          flipping={flipping}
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

function BinderRings() {
  return (
    <div className="calendar-binder" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="calendar-ring" />
      ))}
    </div>
  )
}

function PaperSheet({
  value,
  editing,
  variant,
  flipping,
  onDoubleClick,
  onChange,
  onKeyDown,
}: {
  value: string
  editing: boolean
  variant: 'top' | 'bottom'
  flipping: boolean
  onDoubleClick: (e: React.MouseEvent) => void
  onChange: (v: string) => void
  onKeyDown: (e: React.KeyboardEvent) => void
}) {
  const sheetClass =
    variant === 'top'
      ? 'calendar-sheet calendar-sheet-top'
      : 'calendar-sheet calendar-sheet-bottom'
  const flipClass = flipping
    ? variant === 'top'
      ? 'is-flipping-out'
      : 'is-flipping-out-delayed'
    : 'is-flipping-in'

  return (
    <div
      className={`${sheetClass} ${flipClass} flex-1 flex items-center justify-center p-6 md:p-8`}
      onDoubleClick={onDoubleClick}
    >
      {editing ? (
        <textarea
          className="w-full h-full text-4xl md:text-6xl font-semibold text-center bg-transparent resize-none focus:outline-none text-gray-900"
          value={value}
          autoFocus
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
        />
      ) : (
        <FitText text={value} tone={variant === 'bottom' ? 'blue' : 'dark'} />
      )}
    </div>
  )
}

function FitText({ text, tone }: { text: string; tone: 'dark' | 'blue' }) {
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
      className={`font-semibold text-center leading-tight break-words max-w-full px-2 ${
        tone === 'blue' ? 'text-blue-800' : 'text-gray-900'
      }`}
    >
      {text}
    </p>
  )
}
