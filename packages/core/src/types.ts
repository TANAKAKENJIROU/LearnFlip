export type UiLanguage = 'vi' | 'en' | 'ja'

export type RunMode = 'forward' | 'random'

export type PresentationTheme = 'light' | 'dark' | 'transparent'

export interface Deck {
  id: string
  name: string
  description?: string
  coverPath?: string
  entryCount: number
  visibleCount: number
  createdAt: Date
  updatedAt: Date
}

export interface Entry {
  id: string
  deckId: string
  term: string
  meaning: string
  visible: boolean
  order: number
  updatedAt: Date
}

export type PlaybackState = 'idle' | 'running' | 'paused'

export interface PlaybackCard {
  entryId: string
  term: string
  meaning: string
}

export interface AppSettings {
  uiLanguage: UiLanguage
  intervalMs: number
  flipAnimation: boolean
  presentationFontScale: number
  showProgressInPresentation: boolean
  runMode: RunMode
  presentationTheme: PresentationTheme
}

export const DEFAULT_SETTINGS: AppSettings = {
  uiLanguage: 'vi',
  intervalMs: 3000,
  flipAnimation: true,
  presentationFontScale: 1,
  showProgressInPresentation: false,
  runMode: 'forward',
  presentationTheme: 'light',
}
