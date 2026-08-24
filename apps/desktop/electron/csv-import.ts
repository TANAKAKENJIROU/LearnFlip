import Papa from 'papaparse'

export interface CsvVocabRow {
  term: string
  meaning: string
}

const TERM_KEYS = new Set([
  'term',
  'terms',
  'front',
  'word',
  'words',
  'vocabulary',
  'english',
  'question',
  'tu',
  't?',
  't? v?ng',
  '’PŒê',
  'word_en',
])

const MEANING_KEYS = new Set([
  'meaning',
  'meanings',
  'back',
  'definition',
  'definitions',
  'def',
  'translation',
  'answer',
  'nghia',
  'ngh?a',
  'ˆÓ–¡',
  'description',
  'desc',
  'vietnamese',
  'vi',
])

function stripBom(text: string): string {
  return text.replace(/^\uFEFF/, '')
}

export function normalizeCsvHeader(header: string): string {
  return stripBom(header).trim().toLowerCase()
}

function pickColumn(row: Record<string, string>, keys: Set<string>): string {
  for (const [rawKey, rawValue] of Object.entries(row)) {
    const key = normalizeCsvHeader(rawKey)
    if (keys.has(key)) return String(rawValue ?? '').trim()
  }
  return ''
}

function rowsFromObjects(data: Record<string, string>[]): CsvVocabRow[] {
  return data
    .map((row) => ({
      term: pickColumn(row, TERM_KEYS),
      meaning: pickColumn(row, MEANING_KEYS),
    }))
    .filter((row) => row.term && row.meaning)
}

function isLikelyHeader(cells: string[]): boolean {
  if (cells.length < 2) return false
  const a = normalizeCsvHeader(cells[0] ?? '')
  const b = normalizeCsvHeader(cells[1] ?? '')
  return TERM_KEYS.has(a) || MEANING_KEYS.has(b) || MEANING_KEYS.has(a) || TERM_KEYS.has(b)
}

function rowsFromMatrix(matrix: string[][]): CsvVocabRow[] {
  if (matrix.length === 0) return []
  const start = isLikelyHeader(matrix[0] ?? []) ? 1 : 0
  return matrix
    .slice(start)
    .map((cells) => ({
      term: String(cells[0] ?? '').trim(),
      meaning: String(cells[1] ?? '').trim(),
    }))
    .filter((row) => row.term && row.meaning)
}

export function parseCsvVocabulary(content: string): CsvVocabRow[] {
  const cleaned = stripBom(content)

  const withHeader = Papa.parse<Record<string, string>>(cleaned, {
    header: true,
    skipEmptyLines: true,
    transformHeader: normalizeCsvHeader,
  })

  const fromHeader = rowsFromObjects(withHeader.data)
  if (fromHeader.length > 0) return fromHeader

  const matrix = Papa.parse<string[]>(cleaned, {
    header: false,
    skipEmptyLines: true,
  }).data as string[][]

  return rowsFromMatrix(matrix)
}

export function readCsvFileSync(readFile: (path: string) => string, csvPath: string): CsvVocabRow[] {
  const content = readFile(csvPath)
  return parseCsvVocabulary(content)
}
