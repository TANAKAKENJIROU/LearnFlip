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

function patchExe(rcedit, exe, ico) {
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
    'Copyright (c) TANAKAKENJIROU',
  ])
}

export default async function afterPack(context) {
  const productName = context.packager.appInfo.productName

  if (process.platform === 'darwin') {
    const appBundle = path.join(context.appOutDir, `${productName}.app`)
    if (!fs.existsSync(appBundle)) {
      console.warn(`afterPack: macOS app bundle missing at ${appBundle}`)
      return
    }
    const entitlements = path.join(context.packager.projectDir, 'entitlements.mac.plist')
    const signArgs = ['--force', '--deep']
    if (fs.existsSync(entitlements)) {
      signArgs.push('--entitlements', entitlements)
    }
    signArgs.push('--sign', '-', appBundle)
    execFileSync('codesign', signArgs, { stdio: 'inherit' })
    console.log(`Ad-hoc signed ${appBundle}`)
    return
  }

  if (process.platform !== 'win32') return
  const ico = path.join(context.packager.projectDir, 'build/icon.ico')
  const rcedit = findRcedit()
  if (!rcedit || !fs.existsSync(ico)) {
    console.warn('afterPack: rcedit or icon missing; Windows branding may stay Electron')
    return
  }

  const targets = [
    path.join(context.appOutDir, `${productName}.exe`),
    path.join(context.appOutDir, 'electron.exe'),
  ]

  for (const exe of targets) {
    if (!fs.existsSync(exe)) continue
    patchExe(rcedit, exe, ico)
    console.log(`Applied LearnFlip icon + version metadata to ${exe}`)
  }
}
