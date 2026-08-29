import { execFileSync } from 'child_process'
import fs from 'fs'
import path from 'path'

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name)
    let stat
    try {
      stat = fs.lstatSync(full)
    } catch {
      continue
    }
    if (stat.isDirectory()) {
      walk(full, out)
      continue
    }
    if (!stat.isFile() || !(stat.mode & 0o111)) continue
    try {
      const kind = execFileSync('file', ['-b', full], { encoding: 'utf8' })
      if (/Mach-O|executable/.test(kind)) out.push(full)
    } catch {
      // ignore
    }
  }
  return out
}

function signMacApp(appBundle, entitlements) {
  const contents = path.join(appBundle, 'Contents')
  const targets = walk(contents).sort((a, b) => b.length - a.length)

  for (const target of targets) {
    const args = ['--force', '--sign', '-']
    if (fs.existsSync(entitlements)) {
      args.push('--entitlements', entitlements)
    }
    args.push(target)
    execFileSync('codesign', args, { stdio: 'inherit' })
  }

  const appArgs = ['--force', '--sign', '-']
  if (fs.existsSync(entitlements)) {
    appArgs.push('--entitlements', entitlements)
  }
  appArgs.push(appBundle)
  execFileSync('codesign', appArgs, { stdio: 'inherit' })
  execFileSync('codesign', ['--verify', '--verbose=2', appBundle], { stdio: 'inherit' })
}

export { signMacApp }
