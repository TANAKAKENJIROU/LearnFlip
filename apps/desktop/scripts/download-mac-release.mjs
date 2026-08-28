import { execFileSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const desktopDir = path.resolve(__dirname, '..')
const macDir = path.join(desktopDir, 'release-mac')
const version = JSON.parse(
  fs.readFileSync(path.join(desktopDir, 'package.json'), 'utf-8'),
).version
const tag = `v${version}`

if (fs.existsSync(macDir)) {
  fs.rmSync(macDir, { recursive: true, force: true })
}
fs.mkdirSync(macDir, { recursive: true })

console.log(`Downloading macOS artifacts for ${tag}...`)
execFileSync(
  'gh',
  ['release', 'download', tag, '--dir', macDir, '--pattern', '*.dmg', '--pattern', '*.zip'],
  { stdio: 'inherit' },
)

const files = fs.readdirSync(macDir)
if (files.length === 0) {
  console.error(`No macOS artifacts found for ${tag}`)
  process.exit(1)
}

console.log(`macOS release saved to ${macDir}:`)
for (const f of files) console.log(`  - ${f}`)
