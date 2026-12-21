// Compiles the web and the process of Electron into dist/. With --release it is the content of an
// installer, which keeps the address of the API it was built with (MENTORA_API_URL).
import { spawnSync } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const desktop = join(dirname(fileURLToPath(import.meta.url)), '..')
const web = join(desktop, '..', 'web')
const release = process.argv.includes('--release')

function apiAddress() {
  let given = process.env.MENTORA_API_URL?.trim()
  while (given?.endsWith('/')) given = given.slice(0, -1)
  // A published installer pointing at the computer of whoever installs it would be useless.
  if (!given && release && process.env.CI) throw new Error('MENTORA_API_URL is not set')
  const address = given || 'http://localhost:8081'
  if (!/^https:\/\/[^/\s]|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(address)) {
    throw new Error(`MENTORA_API_URL must use https, or be on your computer: ${address}`)
  }
  return address
}

/** Runs the command line of a dependency of `from` with Node, the same on every system. */
function run(from, name, bin, args, env = {}) {
  const root = dirname(createRequire(join(from, 'package.json')).resolve(`${name}/package.json`))
  const result = spawnSync(process.execPath, [join(root, bin), ...args], {
    cwd: from,
    env: { ...process.env, ...env },
    stdio: 'inherit',
  })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const apiUrl = apiAddress()
rmSync(join(desktop, 'dist'), { recursive: true, force: true })
// The window asks /api on its own address and main.ts forwards it.
run(web, 'vite', 'bin/vite.js', ['build', '--outDir', join(desktop, 'dist', 'web'), '--emptyOutDir'], {
  VITE_API_BASE_URL: '/api',
  WEB_BASE_PATH: '',
})
run(desktop, 'typescript', 'bin/tsc', ['-p', 'tsconfig.build.json'])
writeFileSync(join(desktop, 'dist', 'config.json'), `${JSON.stringify({ apiUrl })}\n`)
console.log(`Desktop application built. API: ${apiUrl}`)
