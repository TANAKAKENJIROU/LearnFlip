import type { Entry, PlaybackCard } from './types'

/** Build ordered playlist from selected decks ? visible entries only. */
export function buildPlaylist(
  entries: Entry[],
  deckOrder: string[],
): PlaybackCard[] {
  const byDeck = new Map<string, Entry[]>()

  for (const entry of entries) {
    if (!entry.visible) continue
    const list = byDeck.get(entry.deckId) ?? []
    list.push(entry)
    byDeck.set(entry.deckId, list)
  }

  const cards: PlaybackCard[] = []

  for (const deckId of deckOrder) {
    const deckEntries = byDeck.get(deckId)
    if (!deckEntries) continue

    deckEntries.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))

    for (const e of deckEntries) {
      cards.push({
        entryId: e.id,
        term: e.term,
        meaning: e.meaning,
      })
    }
  }

  return cards
}

export function clampIntervalMs(ms: number): number {
  const min = 500
  const max = 60_000
  return Math.min(max, Math.max(min, ms))
}
