import fs from 'fs'
import path from 'path'
import { execFileSync } from 'child_process'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const releaseDir = path.resolve(__dirname, '../release')

if (!fs.existsSync(releaseDir)) {
  console.log('No release folder to verify')
  process.exit(0)
}

const apps = ['mac/LearnFlip.app', 'mac-arm64/LearnFlip.app']
let verified = 0

for (const rel of apps) {
  const app = path.join(releaseDir, rel)
  if (!fs.existsSync(app)) continue
  execFileSync('codesign', ['--verify', '--verbose=2', app], { stdio: 'inherit' })
  console.log(`Verified signature: ${rel}`)
  verified++
}

if (verified === 0) {
  console.warn('No macOS app bundles found to verify (already cleaned?)')
}
