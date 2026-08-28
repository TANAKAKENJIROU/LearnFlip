import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const releaseDir = path.resolve(__dirname, '../release')

if (!fs.existsSync(releaseDir)) {
  console.log('No release folder to clean')
  process.exit(0)
}

const pkg = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf-8'),
)
const version = pkg.version
const isMac = process.platform === 'darwin'

const keepPatterns = isMac
  ? [new RegExp(`^LearnFlip-${version.replace(/\./g, '\\.')}-.*\\.(dmg|zip)$`)]
  : [
      new RegExp(`^LearnFlip Setup ${version.replace(/\./g, '\\.')}\\.exe$`),
      /^LearnFlip\.exe$/,
    ]

const junkPatterns = [
  /^builder-debug\.yml$/,
  /\.blockmap$/,
  /^__uninstaller-nsis-/,
  /^win-unpacked$/,
  /^mac$/,
  /^mac-arm64$/,
  /^mac-universal$/,
]

function removeEntry(name) {
  const full = path.join(releaseDir, name)
  try {
    fs.rmSync(full, { recursive: true, force: true })
    console.log(`Removed ${name}`)
    return true
  } catch (err) {
    if (err && (err.code === 'EPERM' || err.code === 'EBUSY')) {
      console.warn(`Skipped ${name} (file in use ? close LearnFlip and run package:clean)`)
      return false
    }
    throw err
  }
}

for (const name of fs.readdirSync(releaseDir)) {
  if (keepPatterns.some((re) => re.test(name))) continue
  if (junkPatterns.some((re) => re.test(name))) {
    removeEntry(name)
    continue
  }
  removeEntry(name)
}

if (isMac) {
  console.log(`Release cleaned: LearnFlip-${version} macOS .dmg/.zip artifacts`)
} else {
  console.log(`Release cleaned: LearnFlip.exe + LearnFlip Setup ${version}.exe`)
}
