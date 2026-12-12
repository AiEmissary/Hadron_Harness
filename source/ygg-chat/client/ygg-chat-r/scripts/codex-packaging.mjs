import fs from 'node:fs'
import path from 'node:path'
import runtime from '../vendor/codex/package.json' with { type: 'json' }
export function codexResource(appDir, platform, arch) {
  if (platform !== 'win32' || arch !== 'x64') throw new Error('Hadron Codex packaging is currently validated for Windows x64 only')
  const version = runtime.dependencies['@openai/codex']
  const vendor = fs.realpathSync(path.join(appDir, 'vendor/codex'))
  const staged = path.join(vendor, 'node_modules', '.hadron-runtime', version)
  const root = fs.existsSync(staged) ? fs.realpathSync(staged) : vendor
  const withinVendor = path.relative(vendor, root)
  if (withinVendor.startsWith('..') || path.isAbsolute(withinVendor)) throw new Error('Codex runtime escapes vendor directory')
  const wrapper = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  if (wrapper.dependencies?.['@openai/codex'] !== version) throw new Error('Unexpected pinned Codex version')
  const relative = 'node_modules/@openai/codex-win32-x64'
  const directory = fs.realpathSync(path.join(root, relative))
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, 'package.json'), 'utf8'))
  if (manifest.name !== '@openai/codex' || manifest.version !== `${version}-win32-x64`) throw new Error('Unexpected Codex native package')
  const binary = fs.realpathSync(path.join(directory, 'vendor/x86_64-pc-windows-msvc/bin/codex.exe'))
  for (const target of [directory, binary]) {
    const within = path.relative(root, target)
    if (within.startsWith('..') || path.isAbsolute(within)) throw new Error('Codex target escapes vendor directory')
  }
  if (!fs.statSync(binary).size) throw new Error('Codex executable is empty')
  for (const name of ['LICENSE', 'NOTICE']) if (!fs.statSync(path.join(root, name)).isFile()) throw new Error('Missing Codex notices')
  return { from: root, to: 'codex', filter: ['package.json', 'package-lock.json', 'README.md', 'LICENSE', 'NOTICE', `${relative}/**/*`,
    'node_modules/@openai/codex/package.json', 'node_modules/@openai/codex/README*'] }
}
