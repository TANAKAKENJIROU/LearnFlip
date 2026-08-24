import type { DeckWithStats, EntryRow } from './types'

export interface AppSettings {
  uiLanguage: string
  intervalMs: number
  flipAnimation: boolean
  presentationFontScale: number
  showProgressInPresentation: boolean
}

export interface PresentationSession {
  cards: { entryId: string; term: string; meaning: string }[]
  intervalMs: number
  deckOrder: string[]
}
