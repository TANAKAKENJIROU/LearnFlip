import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const root = path.dirname(fileURLToPath(import.meta.url))
const cjs = path.join(root, '..', 'dist-electron', 'preload.cjs')
const js = path.join(root, '..', 'dist-electron', 'preload.js')

if (!fs.existsSync(cjs)) {
  console.error('preload.cjs not found')
  process.exit(1)
}

fs.copyFileSync(cjs, js)
fs.unlinkSync(cjs)
console.log('Wrote dist-electron/preload.js (CommonJS)')
