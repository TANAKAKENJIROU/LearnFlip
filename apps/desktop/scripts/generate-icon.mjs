import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { Resvg } from '@resvg/resvg-js'
import pngToIco from 'png-to-ico'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const svgPath = path.resolve(root, '../../assets/icon/learnflip-icon.svg')
const outDir = path.join(root, 'build')

if (!fs.existsSync(svgPath)) {
  console.error(`Icon SVG not found: ${svgPath}`)
  process.exit(1)
}

fs.mkdirSync(outDir, { recursive: true })

function renderSvg(size) {
  const svg = fs.readFileSync(svgPath, 'utf-8')
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: size },
    font: {
      loadSystemFonts: true,
    },
  })
  return resvg.render().asPng()
}

const sizes = [256, 128, 64, 32, 16]
const pngBuffers = sizes.map((size) => renderSvg(size))

fs.writeFileSync(path.join(outDir, 'icon.png'), pngBuffers[0])
const ico = await pngToIco(pngBuffers)
fs.writeFileSync(path.join(outDir, 'icon.ico'), ico)

const publicDir = path.join(root, 'public')
fs.mkdirSync(publicDir, { recursive: true })
fs.writeFileSync(path.join(publicDir, 'icon.png'), pngBuffers[0])
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), ico)

console.log('Generated build/icon.png, build/icon.ico, public/icon.png, public/favicon.ico')
