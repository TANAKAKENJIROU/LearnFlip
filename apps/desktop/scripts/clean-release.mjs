import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const releaseDir = path.resolve(__dirname, '../release')

if (!fs.existsSync(releaseDir)) {
  console.log('No release folder to clean')
  process.exit(0)
}

const keepNames = new Set(['win-unpacked'])
const keepPatterns = [/^LearnFlip Setup .+\.exe$/]

for (const name of fs.readdirSync(releaseDir)) {
  const full = path.join(releaseDir, name)
  const keep =
    keepNames.has(name) || keepPatterns.some((re) => re.test(name))
  if (keep) continue
  fs.rmSync(full, { recursive: true, force: true })
  console.log(`Removed ${name}`)
}

console.log('Release cleaned: kept installer .exe and win-unpacked/')
