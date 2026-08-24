import { clampIntervalMs } from './playlist'
import type { PlaybackCard, PlaybackState } from './types'

type CardListener = (card: PlaybackCard, index: number) => void
type StateListener = (state: PlaybackState) => void

/** Platform-agnostic playback engine ? usable on desktop and mobile. */
export class PlaybackController {
  private state: PlaybackState = 'idle'
  private cards: PlaybackCard[] = []
  private index = 0
  private intervalMs = 3000
  private timer: ReturnType<typeof setTimeout> | null = null
  private cardListeners = new Set<CardListener>()
  private stateListeners = new Set<StateListener>()

  start(cards: PlaybackCard[], intervalMs: number): void {
    if (cards.length === 0) {
      throw new Error('No visible entries to play')
    }

    this.cards = cards
    this.intervalMs = clampIntervalMs(intervalMs)
    this.index = 0
    this.setState('running')
    this.emitCard()
    this.scheduleNext()
  }

  pause(): void {
    if (this.state !== 'running') return
    this.clearTimer()
    this.setState('paused')
  }

  resume(): void {
    if (this.state !== 'paused') return
    this.setState('running')
    this.scheduleNext()
  }

  toggle(): void {
    if (this.state === 'running') this.pause()
    else if (this.state === 'paused') this.resume()
  }

  stop(): void {
    this.clearTimer()
    this.cards = []
    this.index = 0
    this.setState('idle')
  }

  setIntervalMs(ms: number): void {
    this.intervalMs = clampIntervalMs(ms)
    if (this.state === 'running') {
      this.clearTimer()
      this.scheduleNext()
    }
  }

  /** Replace the playlist while keeping the current entry when it still exists. */
  replacePlaylist(cards: PlaybackCard[]): void {
    if (cards.length === 0) {
      this.stop()
      return
    }
    const currentId = this.getCurrentCard()?.entryId
    this.cards = cards
    const idx = currentId ? cards.findIndex((c) => c.entryId === currentId) : -1
    this.index = idx >= 0 ? idx : Math.min(this.index, cards.length - 1)
    if (this.state === 'idle') return
    this.emitCard()
  }

  updateCurrentCard(patch: Partial<PlaybackCard>): void {
    const current = this.getCurrentCard()
    if (!current) return
    this.cards[this.index] = { ...current, ...patch }
    this.emitCard()
  }

  getState(): PlaybackState {
    return this.state
  }

  getCurrentCard(): PlaybackCard | null {
    return this.cards[this.index] ?? null
  }

  getProgress(): { current: number; total: number } {
    return {
      current: this.cards.length ? this.index + 1 : 0,
      total: this.cards.length,
    }
  }

  onCardChange(listener: CardListener): () => void {
    this.cardListeners.add(listener)
    return () => this.cardListeners.delete(listener)
  }

  onStateChange(listener: StateListener): () => void {
    this.stateListeners.add(listener)
    return () => this.stateListeners.delete(listener)
  }

  private scheduleNext(): void {
    this.clearTimer()
    this.timer = setTimeout(() => this.advance(), this.intervalMs)
  }

  private advance(): void {
    if (this.cards.length === 0) return
    this.index = (this.index + 1) % this.cards.length
    this.emitCard()
    if (this.state === 'running') this.scheduleNext()
  }

  private emitCard(): void {
    const card = this.getCurrentCard()
    if (!card) return
    for (const listener of this.cardListeners) {
      listener(card, this.index)
    }
  }

  private setState(state: PlaybackState): void {
    this.state = state
    for (const listener of this.stateListeners) {
      listener(state)
    }
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }
}
