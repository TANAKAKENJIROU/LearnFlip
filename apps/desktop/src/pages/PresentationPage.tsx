import { useEffect, useRef, useState } from 'react'
import { PlaybackController } from '@learnflip/core'
import { applyUiTheme } from '../theme'

interface Session {
  cards: { entryId: string; term: string; meaning: string }[]
  intervalMs: number
}

type Card = { entryId: string; term: string; meaning: string }
type ResizeEdge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

export default function PresentationPage() {
  const api = window.learnflip
  const controllerRef = useRef(new PlaybackController())
  const [card, setCard] = useState<Card | null>(null)
  const [currentTerm, setCurrentTerm] = useState('')
  const [currentMeaning, setCurrentMeaning] = useState('')
  const [outgoingTerm, setOutgoingTerm] = useState('')
  const [flipping, setFlipping] = useState(false)
  const [editing, setEditing] = useState<'term' | 'meaning' | null>(null)
  const [draft, setDraft] = useState('')
  const wasRunningRef = useRef(false)
  const firstCardRef = useRef(true)
  const flippingRef = useRef(false)
  const pendingRef = useRef<Card | null>(null)
  const currentRef = useRef<Card | null>(null)
  const resizeRef = useRef<{ edge: ResizeEdge; x: number; y: number } | null>(null)
  const dragRef = useRef<{ active: boolean; moved: boolean; raf: number; x: number; y: number } | null>(
    null,
  )

  useEffect(() => {
    document.documentElement.classList.add('presentation-mode')
    document.body.classList.add('presentation-mode')
    void api.settings.getAll().then((s) => applyUiTheme(s.uiTheme === 'dark' ? 'dark' : 'light'))
    const offTheme = api.settings.onChanged((payload) => {
      if (payload.key === 'uiTheme') {
        applyUiTheme(payload.value === 'dark' ? 'dark' : 'light')
      }
    })
    return () => {
      offTheme()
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

    const showSilent = (next: Card) => {
      currentRef.current = next
      setCard(next)
      setCurrentTerm(next.term)
      setCurrentMeaning(next.meaning)
    }

    const startFlip = (next: Card) => {
      const prev = currentRef.current
      if (!prev) {
        showSilent(next)
        return
      }
      flippingRef.current = true
      setOutgoingTerm(prev.term)
      showSilent(next)
      setFlipping(true)
    }

    const applyIncoming = (next: Card) => {
      if (firstCardRef.current) {
        firstCardRef.current = false
        showSilent(next)
        return
      }
      const prev = currentRef.current
      if (prev && prev.entryId === next.entryId) {
        showSilent(next)
        return
      }
      if (flippingRef.current) {
        pendingRef.current = next
        return
      }
      startFlip(next)
    }

    void api.presentation.getSession().then((session: Session | null) => {
      if (!session?.cards?.length) return
      controller.start(session.cards, session.intervalMs)
    })

    const offCard = controller.onCardChange((c) => {
      applyIncoming({ ...c, entryId: c.entryId })
    })
    const offState = controller.onStateChange(() => {})
    const offUpdated = api.presentation.onUpdated((session) => {
      if (!session) return
      if (typeof session.intervalMs === 'number') {
        controller.setIntervalMs(session.intervalMs)
      }
      if (session.cards?.length) {
        controller.replacePlaylist(session.cards)
      }
    })

    return () => {
      offCard()
      offState()
      offUpdated()
      controller.stop()
    }
  }, [])

  const finishFlip = () => {
    flippingRef.current = false
    setFlipping(false)
    const queued = pendingRef.current
    pendingRef.current = null
    if (queued) {
      requestAnimationFrame(() => {
        const prev = currentRef.current
        if (!prev || prev.entryId === queued.entryId) {
          currentRef.current = queued
          setCard(queued)
          setCurrentTerm(queued.term)
          setCurrentMeaning(queued.meaning)
          return
        }
        flippingRef.current = true
        setOutgoingTerm(prev.term)
        currentRef.current = queued
        setCard(queued)
        setCurrentTerm(queued.term)
        setCurrentMeaning(queued.meaning)
        setFlipping(true)
      })
    }
  }

  const onDragDown = (e: React.PointerEvent) => {
    if (editing || e.button !== 0) return
    if ((e.target as HTMLElement).closest('.resize-handle')) return
    if ((e.target as HTMLElement).closest('textarea')) return
    const margin = 8
    if (
      e.clientX <= margin ||
      e.clientY <= margin ||
      e.clientX >= window.innerWidth - margin ||
      e.clientY >= window.innerHeight - margin
    ) {
      return
    }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    dragRef.current = { active: true, moved: false, raf: 0, x: e.screenX, y: e.screenY }
    api.window.dragStart()
  }

  const onDragMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (!d?.active) return
    if (!d.moved && Math.hypot(e.screenX - d.x, e.screenY - d.y) < 3) return
    d.moved = true
    if (d.raf) return
    d.raf = requestAnimationFrame(() => {
      d.raf = 0
      api.window.dragTo()
    })
  }

  const onDragUp = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (d?.raf) cancelAnimationFrame(d.raf)
    dragRef.current = null
    api.window.dragEnd()
    try {
      ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
    } catch {
      /* already released */
    }
    if (!d || d.moved || editing || flipping) return
    controllerRef.current.toggle()
  }

  const onResizeDown = (edge: ResizeEdge, e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragRef.current = null
    api.window.dragEnd()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    resizeRef.current = { edge, x: e.screenX, y: e.screenY }
  }

  const onResizeMove = (e: React.PointerEvent) => {
    const r = resizeRef.current
    if (!r) return
    const dx = e.screenX - r.x
    const dy = e.screenY - r.y
    if (dx === 0 && dy === 0) return
    r.x = e.screenX
    r.y = e.screenY
    api.window.resizeBy(r.edge, dx, dy)
  }

  const onResizeUp = (e: React.PointerEvent) => {
    if (!resizeRef.current) return
    resizeRef.current = null
    try {
      ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
    } catch {
      /* already released */
    }
  }

  const startEdit = (field: 'term' | 'meaning') => {
    if (!card) return
    wasRunningRef.current = controllerRef.current.getState() === 'running'
    controllerRef.current.pause()
    setEditing(field)
    setDraft(field === 'term' ? currentTerm : currentMeaning)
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

  const edges: ResizeEdge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']

  if (!card) {
    return (
      <div className="h-screen w-screen bg-transparent presentation-frame">
        {edges.map((edge) => (
          <div
            key={edge}
            className={`resize-handle resize-${edge}`}
            onPointerDown={(e) => onResizeDown(edge, e)}
            onPointerMove={onResizeMove}
            onPointerUp={onResizeUp}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="h-screen w-screen bg-transparent presentation-frame">
      {edges.map((edge) => (
        <div
          key={edge}
          className={`resize-handle resize-${edge}`}
          onPointerDown={(e) => onResizeDown(edge, e)}
          onPointerMove={onResizeMove}
          onPointerUp={onResizeUp}
        />
      ))}

      <div
        className="presentation-drag h-full w-full select-none cursor-grab active:cursor-grabbing"
        onPointerDown={onDragDown}
        onPointerMove={onDragMove}
        onPointerUp={onDragUp}
        role="presentation"
      >
        <div className={`calendar-book${flipping ? ' is-flipping' : ''}`}>
          <div className="paper-slot paper-slot-top">
            <div className="paper-sheet paper-under">
              {editing === 'term' ? (
                <textarea
                  className="sheet-input presentation-nodrag"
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
                  <FitText text={currentTerm} tone="term" />
                </div>
              )}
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
                  className="sheet-input text-blue-900 presentation-nodrag"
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
                  <FitText text={currentMeaning} tone="meaning" />
                </div>
              )}
            </div>
          </div>

          {flipping && (
            <div className="flip-leaf is-flipping" onAnimationEnd={finishFlip}>
              <div className="flip-face flip-face-front">
                <div className="sheet-content">
                  <FitText text={outgoingTerm} tone="term" />
                </div>
                <div className="flip-binder" aria-hidden="true">
                  {Array.from({ length: 14 }, (_, i) => (
                    <span key={i} className="calendar-ring" />
                  ))}
                </div>
              </div>
              <div className="flip-face flip-face-back flip-face-back-fill">
                <div className="sheet-content">
                  <FitText text={currentMeaning} tone="meaning" />
                </div>
                <div className="flip-binder" aria-hidden="true">
                  {Array.from({ length: 14 }, (_, i) => (
                    <span key={i} className="calendar-ring" />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function FitText({ text, tone }: { text: string; tone: 'term' | 'meaning' }) {
  const ref = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const el = ref.current
    const parent = el?.parentElement
    if (!el || !parent) return
    const resize = () => {
      const pad = Math.max(12, Math.floor(Math.min(parent.clientWidth, parent.clientHeight) * 0.06))
      let size = Math.min(parent.clientHeight * 0.36, parent.clientWidth * 0.12, 110)
      el.style.fontSize = `${size}px`
      while (
        size > 14 &&
        (el.scrollHeight > parent.clientHeight - pad || el.scrollWidth > parent.clientWidth - pad)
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
      className={`sheet-text-${tone} font-semibold text-center leading-tight break-words max-w-full px-2`}
    >
      {text}
    </p>
  )
}
