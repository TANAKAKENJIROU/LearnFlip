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
  const [displayTerm, setDisplayTerm] = useState('')
  const [displayMeaning, setDisplayMeaning] = useState('')
  const [flipPhase, setFlipPhase] = useState<'idle' | 'out' | 'in'>('idle')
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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') void api.presentation.close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const controller = controllerRef.current

    void api.presentation.getSession().then((session: Session | null) => {
      if (!session?.cards?.length) return
      controller.start(session.cards, session.intervalMs)
    })

    const offCard = controller.onCardChange((c) => {
      const next = { ...c, entryId: c.entryId }
      if (firstCardRef.current) {
        firstCardRef.current = false
        setCard(next)
        setDisplayTerm(next.term)
        setDisplayMeaning(next.meaning)
        return
      }
      setFlipPhase('out')
      window.setTimeout(() => {
        setCard(next)
        setDisplayTerm(next.term)
        setDisplayMeaning(next.meaning)
        setFlipPhase('in')
        window.setTimeout(() => setFlipPhase('idle'), 420)
      }, 320)
    })
    const offState = controller.onStateChange(() => {})

    return () => {
      offCard()
      offState()
      controller.stop()
    }
  }, [])

  const handleAreaClick = () => {
    if (editing || flipPhase !== 'idle') return
    controllerRef.current.toggle()
  }

  const startEdit = (field: 'term' | 'meaning') => {
    if (!card) return
    wasRunningRef.current = controllerRef.current.getState() === 'running'
    controllerRef.current.pause()
    setEditing(field)
    setDraft(field === 'term' ? displayTerm : displayMeaning)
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
    if (patch.term) setDisplayTerm(patch.term)
    if (patch.meaning) setDisplayMeaning(patch.meaning)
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
    return <div className="h-screen w-screen bg-transparent" />
  }

  const topFlipClass =
    flipPhase === 'out' ? 'sheet-flip-out' : flipPhase === 'in' ? 'sheet-flip-in' : ''

  return (
    <div
      className="h-screen w-screen bg-transparent flex items-center justify-center select-none cursor-pointer"
      onClick={handleAreaClick}
      role="presentation"
    >
      <div className="calendar-float w-[92%] h-[92%] max-w-[920px] max-h-[920px] aspect-square">
        <div className="calendar-spine" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <span key={i} className="calendar-ring" />
          ))}
        </div>

        <div className="calendar-pages">
          <div className={`paper-sheet paper-top ${topFlipClass}`}>
            {editing === 'term' ? (
              <textarea
                className="w-full h-full text-4xl md:text-5xl font-semibold text-center bg-transparent resize-none focus:outline-none text-gray-900 p-4"
                value={draft}
                autoFocus
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKeyDown}
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center p-5"
                onDoubleClick={(e) => {
                  e.stopPropagation()
                  startEdit('term')
                }}
              >
                <FitText text={displayTerm} tone="dark" />
              </div>
            )}
          </div>

          <div className="paper-sheet paper-bottom">
            {editing === 'meaning' ? (
              <textarea
                className="w-full h-full text-4xl md:text-5xl font-semibold text-center bg-transparent resize-none focus:outline-none text-blue-900 p-4"
                value={draft}
                autoFocus
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKeyDown}
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center p-5"
                onDoubleClick={(e) => {
                  e.stopPropagation()
                  startEdit('meaning')
                }}
              >
                <FitText text={displayMeaning} tone="blue" />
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
    let size = Math.min(96, Math.floor(parent.clientHeight * 0.38))
    el.style.fontSize = `${size}px`
    while (
      size > 18 &&
      (el.scrollHeight > parent.clientHeight - 12 || el.scrollWidth > parent.clientWidth - 12)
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
