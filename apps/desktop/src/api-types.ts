import type { DeckWithStats, EntryRow } from './types'

export type RunMode = 'forward' | 'random'
export type PresentationTheme = 'light' | 'dark' | 'transparent'

export interface AppSettings {
  uiLanguage: string
  intervalMs: number
  flipAnimation: boolean
  presentationFontScale: number
  showProgressInPresentation: boolean
  uiTheme: 'light' | 'dark'
  runMode: RunMode
  presentationTheme: PresentationTheme
  presentationTermColor: string
  presentationMeaningColor: string
  presentationAlwaysOnTop: boolean
}

export interface PresentationSession {
  cards: { entryId: string; term: string; meaning: string }[]
  intervalMs: number
  deckOrder: string[]
  runMode: RunMode
}

export interface TopicRow {
  id: string
  name: string
  sort_order: number
  created_at: string
}

export type { DeckWithStats, EntryRow }
