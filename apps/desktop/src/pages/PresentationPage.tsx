import { useEffect, useRef, useState } from 'react'
import { PlaybackController } from '@learnflip/core'

interface Session {
  cards: { entryId: string; term: string; meaning: string }[]
  intervalMs: number
}

type Card = { entryId: string; term: string; meaning: string }

export default function PresentationPage() {
  const api = window.learnflip
  const controllerRef = useRef(new PlaybackController())
  const [card, setCard] = useState<Card | null>(null)
  const [flipFront, setFlipFront] = useState('')
  const [flipBack, setFlipBack] = useState('')
  const [bottomText, setBottomText] = useState('')
  const [flipping, setFlipping] = useState(false)
  const [editing, setEditing] = useState<'term' | 'meaning' | null>(null)
  const [draft, setDraft] = useState('')
  const wasRunningRef = useRef(false)
  const firstCardRef = useRef(true)
  const dragRef = useRef<{ active: boolean; moved: boolean; x: number; y: number } | null>(null)

  useEffect(() => {
    document.documentElement.classList.add('presentation-mode')
    document.body.classList.add('presentation-mode')
    return () => {
      document.documentElement.classList.remove('presentation-mode')
      document.body.classList.remove('presentation-mode')
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editing) setEditing(null)
        else void api.presentation.close()
      }
      if (e.key === ' ' && !editing) {
        e.preventDefault()
        controllerRef.current.toggle()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editing])

  useEffect(() => {
    const controller = controllerRef.current

    void api.presentation.getSession().then((session: Session | null) => {
      if (!session?.cards?.length) return
      controller.start(session.cards, session.intervalMs)
    })

    const offCard = controller.onCardChange((c) => {
      const next: Card = { ...c, entryId: c.entryId }
      if (firstCardRef.current) {
        firstCardRef.current = false
        setCard(next)
        setFlipFront(next.term)
        setFlipBack(next.meaning)
        setBottomText(next.meaning)
        return
      }
      setFlipping(true)
      window.setTimeout(() => {
        setCard(next)
        setFlipFront(next.term)
        setFlipBack(next.meaning)
        setBottomText(next.meaning)
        setFlipping(false)
      }, 580)
    })
    const offState = controller.onStateChange(() => {})

    return () => {
      offCard()
      offState()
      controller.stop()
    }
  }, [])

  const onPointerDown = (e: React.PointerEvent) => {
    if (editing || e.button !== 0) return
    dragRef.current = { active: true, moved: false, x: e.screenX, y: e.screenY }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (!d?.active) return
    const dx = e.screenX - d.x
    const dy = e.screenY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 4) return
    d.moved = true
    d.x = e.screenX
    d.y = e.screenY
    void api.window.moveBy(dx, dy)
  }

  const onPointerUp = () => {
    const d = dragRef.current
    dragRef.current = null
    if (!d || d.moved || editing || flipping) return
    controllerRef.current.toggle()
  }

  const startEdit = (field: 'term' | 'meaning') => {
    if (!card) return
    wasRunningRef.current = controllerRef.current.getState() === 'running'
    controllerRef.current.pause()
    setEditing(field)
    setDraft(field === 'term' ? flipFront : bottomText)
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
    if (patch.term) setFlipFront(patch.term)
    if (patch.meaning) {
      setFlipBack(patch.meaning)
      setBottomText(patch.meaning)
    }
    setEditing(null)
    if (wasRunningRef.current) controllerRef.current.resume()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void commitEdit()
    }
    if (e.key === 'Escape') setEditing(null)
  }

  if (!card) {
    return <div className="h-screen w-screen bg-transparent" />
  }

  return (
    <div
      className="h-screen w-screen bg-transparent flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      role="presentation"
    >
      <div className="calendar-book">
        <div className="paper-slot paper-slot-top">
          <div className={`flip-leaf ${flipping ? 'is-flipping' : ''}`}>
            <div className="flip-face flip-face-front">
              {editing === 'term' ? (
                <textarea
                  className="sheet-input"
                  value={draft}
                  autoFocus
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={onKeyDown}
                />
              ) : (
                <div
                  className="sheet-content"
                  onDoubleClick={(e) => {
                    e.stopPropagation()
                    startEdit('term')
                  }}
                >
                  <FitText text={flipFront} tone="dark" />
                </div>
              )}
            </div>
            <div className="flip-face flip-face-back">
              <div className="sheet-content">
                <FitText text={flipBack} tone="blue" />
              </div>
            </div>
          </div>
        </div>

        <div className="calendar-binder-row" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className="calendar-ring" />
          ))}
        </div>

        <div className="paper-slot paper-slot-bottom">
          <div className="paper-sheet paper-bottom-static">
            {editing === 'meaning' ? (
              <textarea
                className="sheet-input text-blue-900"
                value={draft}
                autoFocus
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKeyDown}
              />
            ) : (
              <div
                className="sheet-content"
                onDoubleClick={(e) => {
                  e.stopPropagation()
                  startEdit('meaning')
                }}
              >
                <FitText text={bottomText} tone="blue" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function FitText({ text, tone }: { text: string; tone: 'dark' | 'blue' }) {
  const ref = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const el = ref.current
    const parent = el?.parentElement
    if (!el || !parent) return
    const resize = () => {
      let size = Math.min(parent.clientHeight * 0.42, parent.clientWidth * 0.14, 120)
      el.style.fontSize = `${size}px`
      while (
        size > 14 &&
        (el.scrollHeight > parent.clientHeight - 8 || el.scrollWidth > parent.clientWidth - 8)
      ) {
        size -= 1
        el.style.fontSize = `${size}px`
      }
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(parent)
    return () => ro.disconnect()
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
