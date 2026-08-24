import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

const candidates = [
  path.join(root, 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
  path.join(root, '..', '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
]

const wasmSrc = candidates.find((p) => fs.existsSync(p))
if (!wasmSrc) {
  console.error('sql-wasm.wasm not found. Run pnpm install first.')
  process.exit(1)
}

const wasmDest = path.join(root, 'dist-electron', 'sql-wasm.wasm')
fs.mkdirSync(path.dirname(wasmDest), { recursive: true })
fs.copyFileSync(wasmSrc, wasmDest)
console.log('Copied sql-wasm.wasm to dist-electron')
