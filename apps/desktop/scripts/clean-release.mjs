import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const releaseDir = path.resolve(__dirname, '../release')

if (!fs.existsSync(releaseDir)) {
  console.log('No release folder to clean')
  process.exit(0)
}

const keepNames = new Set(['win-unpacked', 'mac', 'mac-arm64', 'mac-universal'])
const keepPatterns = [
  /^LearnFlip Setup .+\.exe$/,
  /^LearnFlip.+\.dmg$/,
  /^LearnFlip.+\.zip$/,
  /^LearnFlip.+\.app$/,
]

for (const name of fs.readdirSync(releaseDir)) {
  const full = path.join(releaseDir, name)
  const keep = keepNames.has(name) || keepPatterns.some((re) => re.test(name))
  if (keep) continue
  fs.rmSync(full, { recursive: true, force: true })
  console.log(`Removed ${name}`)
}

console.log('Release cleaned: kept Windows installer/portable and macOS dmg/zip')
