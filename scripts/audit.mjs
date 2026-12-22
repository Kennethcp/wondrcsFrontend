import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = process.cwd()
const source = join(root, 'src')
const read = (file) => readFileSync(join(root, file), 'utf8')
const json = (file) => JSON.parse(read(file))

function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return entry.name === 'test' ? [] : sourceFiles(path)
    return /\.[jt]sx?$/.test(entry.name) && !/\.(test|spec)\.[jt]sx?$/.test(entry.name) ? [path] : []
  })
}

function securityFindings() {
  const findings = []
  for (const file of sourceFiles(source)) {
    const content = readFileSync(file, 'utf8')
    if (/console\.(?:log|debug|info|warn|error)\s*\([^)]*(?:token|password|nik|cif|motherMaidenName|birthDate)/i.test(content)) {
      findings.push(`${relative(root, file)}: indikasi pencatatan data sensitif`)
    }
    if (/\bdangerouslySetInnerHTML\b/.test(content)) findings.push(`${relative(root, file)}: penggunaan dangerouslySetInnerHTML`)
  }
  const env = read('.env.example').split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith('#'))
  if (!env.some((line) => line.startsWith('VITE_API_BASE_URL='))) findings.push('.env.example: VITE_API_BASE_URL belum dicantumkan')
  if (env.some((line) => /(?:SECRET|PASSWORD|PRIVATE_KEY|ACCESS_TOKEN|REFRESH_TOKEN)/i.test(line.split('=')[0]))) findings.push('.env.example: nama variabel sensitif ditemukan')
  return findings
}

const securityOnly = process.argv.includes('--security')
const findings = securityFindings()
const checks = securityOnly ? [] : [
  ['Fallback rute SPA (Vercel dan Nginx)', () => json('vercel.json').rewrites?.some((rewrite) => rewrite.destination === '/index.html') && /try_files\s+\$uri\s+\$uri\/\s+\/index\.html;/.test(read('nginx.conf'))],
  ['Struktur Atomic Design', () => ['atoms', 'molecules', 'organisms', 'templates'].every((folder) => existsSync(join(source, 'components', folder)))],
  ['Global utilities dan service API', () => !existsSync(join(source, 'lib')) && ['api', 'audio', 'auth', 'performance', 'routing'].every((folder) => existsSync(join(source, 'utilities', folder))) && existsSync(join(source, 'api', 'http.ts'))],
  ['Dependency Chapter 9', () => ['react', 'react-router', 'zustand', 'immer', 'recharts'].every((name) => Boolean(json('package.json').dependencies[name])) && ['vitest', '@testing-library/react', 'tailwindcss'].every((name) => Boolean(json('package.json').devDependencies[name]))],
  ['Manifest demo sintetis dan target pengujian', () => { const manifest = json('mvp-manifest.json'); return Boolean(manifest.squadName) && manifest.syntheticDataOnly === true && manifest.minTestsPassing >= 3 }],
]
checks.push(['Pemeriksaan statis log sensitif, HTML mentah dan .env.example', () => findings.length === 0])

let passed = 0
for (const [name, check] of checks) {
  const success = Boolean(check())
  console.log(`[${success ? 'PASS' : 'FAIL'}] ${name}`)
  if (success) passed++
}
for (const finding of findings) console.error(`- ${finding}`)
console.log(`Pemeriksaan statis: ${passed}/${checks.length} lulus.`)
if (passed !== checks.length) process.exitCode = 1
