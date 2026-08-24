import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const bundlePath = path.join(root, 'dist-electron', 'csv-import.test.mjs')

execSync(
  `pnpm exec esbuild electron/csv-import.ts --bundle --platform=node --format=esm --outfile=${bundlePath} --external:papaparse`,
  { cwd: root, stdio: 'inherit' },
)

const { parseCsvVocabulary } = await import(pathToFileURL(bundlePath).href)

const samples = [
  path.resolve(root, '../../examples/sample-vocab.csv'),
  'C:\\Users\\K-TANAKA\\Downloads\\Delete fodel\\aws_terms_vocabulary.csv',
]

let failed = false

for (const sample of samples) {
  if (!fs.existsSync(sample)) {
    console.log(`SKIP (missing): ${sample}`)
    continue
  }
  const rows = parseCsvVocabulary(fs.readFileSync(sample, 'utf-8'))
  console.log(`${path.basename(sample)}: ${rows.length} rows`)
  if (rows.length === 0) {
    console.error(`FAIL: no rows parsed from ${sample}`)
    failed = true
    continue
  }
  console.log(`  first: ${rows[0].term} => ${rows[0].meaning.slice(0, 48)}...`)
}

fs.unlinkSync(bundlePath)

if (failed) process.exit(1)
console.log('CSV import tests passed')

function pathToFileURL(p) {
  const resolved = path.resolve(p)
  return new URL(`file:///${resolved.replace(/\\/g, '/')}`)
}
