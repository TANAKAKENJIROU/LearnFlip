/// <reference types="vite/client" />

import type { AppSettings, PresentationSession, TopicRow } from './api-types'
import type { DeckWithStats, EntryRow } from './types'

declare global {
  interface Window {
    learnflip: {
      settings: {
        getAll: () => Promise<AppSettings>
        set: (key: string, value: unknown) => Promise<void>
        onChanged: (cb: (payload: { key: string; value: unknown }) => void) => () => void
      }
      decks: {
        list: () => Promise<DeckWithStats[]>
        create: (name: string, description?: string, topicId?: string | null) => Promise<{ id: string }>
        update: (id: string, patch: Record<string, unknown>) => Promise<void>
        delete: (id: string) => Promise<void>
        setCover: (deckId: string, sourcePath: string) => Promise<string>
      }
      topics: {
        list: () => Promise<TopicRow[]>
        create: (name: string) => Promise<TopicRow>
        update: (id: string, patch: Record<string, unknown>) => Promise<void>
        delete: (id: string) => Promise<void>
      }
      entries: {
        list: (deckId: string) => Promise<EntryRow[]>
        add: (deckId: string, term: string, meaning: string) => Promise<EntryRow>
        update: (id: string, patch: Record<string, unknown>) => Promise<void>
        delete: (id: string) => Promise<void>
        toggleVisible: (id: string, visible: boolean) => Promise<void>
      }
      search: {
        query: (q: string, deckIds?: string[]) => Promise<EntryRow[]>
      }
      dialog: {
        openCsv: () => Promise<string | null>
        openImage: () => Promise<string | null>
      }
      import: {
        csv: (
          path: string,
          name: string,
          description?: string,
          topicId?: string | null,
        ) => Promise<{ deck: { id: string }; count: number }>
      }
      presentation: {
        open: (session: PresentationSession) => Promise<void>
        getSession: () => Promise<PresentationSession | null>
        update: (patch: Partial<PresentationSession>) => Promise<boolean>
        close: () => Promise<void>
        onClosed: (cb: () => void) => () => void
        onUpdated: (cb: (session: PresentationSession) => void) => () => void
      }
      app: {
        getVersion: () => Promise<string>
        onReady: (cb: () => void) => () => void
      }
      window: {
        dragStart: () => void
        dragTo: () => void
        dragEnd: () => void
        resizeBy: (edge: string, dx: number, dy: number) => void
      }
      media: {
        toDataUrl: (filePath: string) => Promise<string | null>
        fileToDataUrl: (filePath: string) => Promise<string | null>
      }
    }
  }
}

export {}
