import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const desktopDir = path.resolve(__dirname, '..')
const releaseDir = path.join(desktopDir, 'release')
const portableDir = path.join(desktopDir, 'portable')

if (!fs.existsSync(releaseDir)) {
  console.log('No release folder to organize')
  process.exit(0)
}

const junkPatterns = [
  /^builder-debug\.yml$/,
  /\.blockmap$/,
  /^__uninstaller-nsis-/,
  /^win-unpacked$/,
]

for (const name of fs.readdirSync(releaseDir)) {
  if (!junkPatterns.some((re) => re.test(name))) continue
  try {
    fs.rmSync(path.join(releaseDir, name), { recursive: true, force: true })
    console.log(`Removed ${name}`)
  } catch (err) {
    if (err && (err.code === 'EPERM' || err.code === 'EBUSY')) {
      console.warn(`Skipped ${name} (file in use)`)
    } else {
      throw err
    }
  }
}

// Legacy dir target leftovers ¨ move out of release/
const unpackedDir = path.join(releaseDir, 'win-unpacked')
if (fs.existsSync(unpackedDir)) {
  if (fs.existsSync(portableDir)) fs.rmSync(portableDir, { recursive: true, force: true })
  fs.cpSync(unpackedDir, portableDir, { recursive: true })
  fs.rmSync(unpackedDir, { recursive: true, force: true })
  console.log(`Moved win-unpacked runtime to ${portableDir}`)
}

// Normalize portable artifact name to LearnFlip.exe
const portableCandidates = fs
  .readdirSync(releaseDir)
  .filter((n) => /^LearnFlip.*\.exe$/i.test(n) && !/^LearnFlip Setup/i.test(n))

for (const name of portableCandidates) {
  if (name === 'LearnFlip.exe') continue
  const dest = path.join(releaseDir, 'LearnFlip.exe')
  if (fs.existsSync(dest)) fs.unlinkSync(dest)
  fs.renameSync(path.join(releaseDir, name), dest)
  console.log(`Renamed ${name} -> LearnFlip.exe`)
}

console.log('Release organized')
