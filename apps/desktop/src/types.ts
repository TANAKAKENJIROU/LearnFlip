export interface DeckRow {
  id: string
  name: string
  description: string | null
  cover_path: string | null
  created_at: string
  updated_at: string
}

export interface DeckWithStats extends DeckRow {
  entryCount: number
  visibleCount: number
}

export interface EntryRow {
  id: string
  deck_id: string
  term: string
  meaning: string
  visible: number
  sort_order: number
  created_at: string
  updated_at: string
}
