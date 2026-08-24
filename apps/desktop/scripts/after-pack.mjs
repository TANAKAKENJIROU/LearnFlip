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
  const exe = path.join(context.appOutDir, `${context.packager.appInfo.productName}.exe`)
  const ico = path.join(context.packager.projectDir, 'build/icon.ico')
  if (!fs.existsSync(exe) || !fs.existsSync(ico)) return

  const rcedit = findRcedit()
  if (!rcedit) {
    console.warn('afterPack: rcedit-x64.exe not found; exe icon may stay default')
    return
  }
  execFileSync(rcedit, [exe, '--set-icon', ico])
  console.log(`Applied LearnFlip icon to ${exe}`)
}
