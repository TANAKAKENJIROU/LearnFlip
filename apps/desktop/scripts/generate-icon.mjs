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

// 1024 for macOS / electron-builder; smaller sizes for Windows .ico
const icoSizes = [256, 128, 64, 32, 16]
const png1024 = renderSvg(1024)
const png256 = renderSvg(256)
const icoBuffers = icoSizes.map((size) => renderSvg(size))

fs.writeFileSync(path.join(outDir, 'icon.png'), png1024)
fs.writeFileSync(path.join(outDir, 'icon-256.png'), png256)
const ico = await pngToIco(icoBuffers)
fs.writeFileSync(path.join(outDir, 'icon.ico'), ico)

const publicDir = path.join(root, 'public')
fs.mkdirSync(publicDir, { recursive: true })
fs.writeFileSync(path.join(publicDir, 'icon.png'), png256)
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), ico)

console.log('Generated build/icon.png (1024), build/icon.ico, public icons')
