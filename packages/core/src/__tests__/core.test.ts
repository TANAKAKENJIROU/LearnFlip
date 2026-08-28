import { describe, expect, it, vi, afterEach } from 'vitest'
import { buildPlaylist, clampIntervalMs, PlaybackController, shufflePlaylist } from '../index'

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

  it('applies a new interval without resetting the card', () => {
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
    pc.setIntervalMs(500)
    vi.advanceTimersByTime(499)
    expect(seen).toEqual(['one'])
    vi.advanceTimersByTime(1)
    expect(seen).toEqual(['one', 'two'])
    pc.stop()
  })

  it('does not advance while locked during a flip', () => {
    vi.useFakeTimers()
    const pc = new PlaybackController()
    const seen: string[] = []
    pc.onCardChange((c) => seen.push(c.term))
    pc.start(
      [
        { entryId: '1', term: 'one', meaning: '1' },
        { entryId: '2', term: 'two', meaning: '2' },
        { entryId: '3', term: 'three', meaning: '3' },
      ],
      500,
    )
    expect(seen).toEqual(['one'])
    vi.advanceTimersByTime(500)
    expect(seen).toEqual(['one', 'two'])
    pc.lockAdvance()
    vi.advanceTimersByTime(5000)
    expect(seen).toEqual(['one', 'two'])
    pc.unlockAdvance()
    vi.advanceTimersByTime(499)
    expect(seen).toEqual(['one', 'two'])
    vi.advanceTimersByTime(1)
    expect(seen).toEqual(['one', 'two', 'three'])
    pc.stop()
  })

  it('keeps the current entry when the playlist is replaced', () => {
    const pc = new PlaybackController()
    const seen: string[] = []
    pc.onCardChange((c) => seen.push(`${c.term}:${c.meaning}`))
    pc.start(
      [
        { entryId: '1', term: 'one', meaning: '1' },
        { entryId: '2', term: 'two', meaning: '2' },
      ],
      60_000,
    )
    pc.replacePlaylist([
      { entryId: '1', term: 'one', meaning: 'uno' },
      { entryId: '2', term: 'two', meaning: '2' },
    ])
    expect(pc.getCurrentCard()?.meaning).toBe('uno')
    expect(seen).toEqual(['one:1', 'one:uno'])
    pc.stop()
  })
})

describe('shufflePlaylist', () => {
  it('returns a permutation of the same cards', () => {
    const cards = [
      { entryId: '1', term: 'a', meaning: '1' },
      { entryId: '2', term: 'b', meaning: '2' },
      { entryId: '3', term: 'c', meaning: '3' },
    ]
    const shuffled = shufflePlaylist(cards, () => 0)
    expect(shuffled.map((c) => c.entryId).sort()).toEqual(['1', '2', '3'])
    expect(shuffled).not.toEqual(cards)
  })
})

describe('clampIntervalMs', () => {
  it('clamps to 500-60000', () => {
    expect(clampIntervalMs(100)).toBe(500)
    expect(clampIntervalMs(3000)).toBe(3000)
    expect(clampIntervalMs(999999)).toBe(60000)
  })
})
