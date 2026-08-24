import { execFileSync } from 'child_process'
import fs from 'fs'
import path from 'path'

function findRcedit() {
  const cacheRoot = path.join(process.env.LOCALAPPDATA || '', 'electron-builder', 'Cache', 'winCodeSign')
  if (!fs.existsSync(cacheRoot)) return null
  const stack = [cacheRoot]
  while (stack.length) {
    const dir = stack.pop()
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name)
      let stat
      try {
        stat = fs.statSync(full)
      } catch {
        continue
      }
      if (stat.isDirectory()) stack.push(full)
      else if (name === 'rcedit-x64.exe') return full
    }
  }
  return null
}

export default async function afterPack(context) {
  const productName = context.packager.appInfo.productName
  const exe = path.join(context.appOutDir, `${productName}.exe`)
  const ico = path.join(context.packager.projectDir, 'build/icon.ico')
  if (!fs.existsSync(exe) || !fs.existsSync(ico)) return

  const rcedit = findRcedit()
  if (!rcedit) {
    console.warn('afterPack: rcedit-x64.exe not found; exe branding may stay default')
    return
  }

  // Replace Electron defaults in PE resources (icon + jump-list / taskbar name)
  execFileSync(rcedit, [
    exe,
    '--set-icon',
    ico,
    '--set-version-string',
    'ProductName',
    'LearnFlip',
    '--set-version-string',
    'FileDescription',
    'LearnFlip',
    '--set-version-string',
    'InternalName',
    'LearnFlip',
    '--set-version-string',
    'OriginalFilename',
    'LearnFlip.exe',
    '--set-version-string',
    'CompanyName',
    'TANAKAKENJIROU',
    '--set-version-string',
    'LegalCopyright',
    'Copyright ? TANAKAKENJIROU',
  ])
  console.log(`Applied LearnFlip icon + version metadata to ${exe}`)
}
