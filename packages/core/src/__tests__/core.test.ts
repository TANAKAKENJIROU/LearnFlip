import { describe, expect, it, vi, afterEach } from 'vitest'
import { buildPlaylist, clampIntervalMs, PlaybackController } from '../index'

describe('buildPlaylist', () => {
  it('orders by deck then sort_order and skips hidden', () => {
    const cards = buildPlaylist(
      [
        {
          id: '1',
          deckId: 'a',
          term: 'A1',
          meaning: 'm1',
          visible: true,
          order: 1,
          updatedAt: new Date(),
        },
        {
          id: '2',
          deckId: 'b',
          term: 'B1',
          meaning: 'm2',
          visible: true,
          order: 0,
          updatedAt: new Date(),
        },
        {
          id: '3',
          deckId: 'a',
          term: 'hidden',
          meaning: 'x',
          visible: false,
          order: 0,
          updatedAt: new Date(),
        },
      ],
      ['a', 'b'],
    )
    expect(cards.map((c) => c.term)).toEqual(['A1', 'B1'])
  })
})

describe('PlaybackController', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('advances cards on timer', () => {
    vi.useFakeTimers()
    const pc = new PlaybackController()
    const seen: string[] = []
    pc.onCardChange((c) => seen.push(c.term))
    pc.start(
      [
        { entryId: '1', term: 'one', meaning: '1' },
        { entryId: '2', term: 'two', meaning: '2' },
      ],
      1000,
    )
    expect(seen).toEqual(['one'])
    vi.advanceTimersByTime(1000)
    expect(seen).toEqual(['one', 'two'])
    pc.stop()
  })
})

describe('clampIntervalMs', () => {
  it('clamps to 500-60000', () => {
    expect(clampIntervalMs(100)).toBe(500)
    expect(clampIntervalMs(3000)).toBe(3000)
    expect(clampIntervalMs(999999)).toBe(60000)
  })
})
