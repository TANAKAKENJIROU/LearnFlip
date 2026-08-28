export interface DeckRow {
  id: string
  name: string
  description: string | null
  cover_path: string | null
  topic_id: string | null
  created_at: string
  updated_at: string
}

export interface TopicRow {
  id: string
  name: string
  sort_order: number
  created_at: string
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
