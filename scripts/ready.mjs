/**
 * One command to get a laptop demo-ready after pulling:  npm run ready
 * Checks .env (never prints a secret), sets up the database, builds, then tells you what to run next.
 */
import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const ok = (m) => console.log(`PASS  ${m}`)
const bad = (m) => { console.log(`FAIL  ${m}`); process.exit(1) }

if (!existsSync('.env')) bad('no .env file: run  cp .env.example .env  then set AUTH_SECRET (and GEMINI_API_KEY for photo analysis)')
const env = Object.fromEntries(readFileSync('.env', 'utf8').split('\n').filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]))
if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 16) bad('AUTH_SECRET in .env is missing or shorter than 16 characters')
ok('.env has AUTH_SECRET')
if (env.GEMINI_API_KEY) ok('.env has GEMINI_API_KEY (value not shown)')
else console.log('WARN  no GEMINI_API_KEY: scans will say "not sure yet; photo not analysed". Add the key to demo the photo step')

const run = (label, cmd) => {
  try { execSync(cmd, { stdio: 'pipe' }); ok(label) } catch (e) { bad(`${label}\n${String(e.stderr || e.message).slice(-800)}`) }
}
run('database set up and seeded (adds admin1@gmail.com)', 'npm run db:setup')
run('production build', 'npm run build')
console.log('\nNext, in this terminal:   npm start')
console.log('Then in a second terminal: npm run preflight -- http://<this laptop\'s Wi-Fi address>:3000')
console.log('Fix every FAIL, read every WARN. Run preflight again at the venue.')
