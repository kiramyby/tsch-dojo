/**
 * Bulk-fetch community solutions from type-challenges GitHub Issues.
 * Uses the shared lib/github-solutions module for fetching logic.
 *
 * Usage:
 *   GITHUB_TOKEN=ghp_xxx bun src/scripts/fetch-solutions.ts [filter]
 *
 * Examples:
 *   GITHUB_TOKEN=xxx bun src/scripts/fetch-solutions.ts         # all challenges
 *   GITHUB_TOKEN=xxx bun src/scripts/fetch-solutions.ts 00004   # filter by id/slug
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { fetchIssueSolutions } from '../lib/github-solutions.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const GITHUB_TOKEN = process.env.GITHUB_TOKEN
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001'
const QUESTIONS_DIR =
  process.env.QUESTIONS_DIR || path.join(__dirname, '../../../../questions')

// ── Helpers ────────────────────────────────────────────────────────────────

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

interface Challenge {
  id: string
  num: number
  difficulty: string
  slug: string
}

function loadChallenges(): Challenge[] {
  if (!fs.existsSync(QUESTIONS_DIR)) {
    console.error(`Questions dir not found: ${QUESTIONS_DIR}`)
    process.exit(1)
  }
  return fs
    .readdirSync(QUESTIONS_DIR)
    .filter((d) => /^\d+-\w+-/.test(d))
    .map((d) => {
      const [numStr, difficulty, ...slugParts] = d.split('-')
      return { id: d, num: parseInt(numStr, 10), difficulty, slug: slugParts.join('-') }
    })
    .sort((a, b) => a.num - b.num)
}

async function importSolutions(
  challengeId: string,
  solutions: Awaited<ReturnType<typeof fetchIssueSolutions>>
) {
  const res = await fetch(`${BACKEND_URL}/api/solutions/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeId, solutions }),
  })
  if (!res.ok) throw new Error(`import failed: ${res.status}`)
  return (await res.json()) as { inserted: number }
}

async function checkRateLimit() {
  try {
    const res = await fetch('https://api.github.com/rate_limit', {
      headers: {
        'User-Agent': 'tsch-dojo',
        ...(GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {}),
      },
    })
    const data = (await res.json()) as { rate: { remaining: number; limit: number; reset: number } }
    const { remaining, limit, reset } = data.rate
    const resetsIn = Math.ceil((reset * 1000 - Date.now()) / 60_000)
    console.log(`  Rate limit: ${remaining}/${limit} remaining (resets in ${resetsIn}m)`)
    if (remaining < 20) {
      console.error('  ⚠️  Too few requests remaining. Wait or provide a GitHub token.')
      process.exit(1)
    }
  } catch {}
}

// ── Main ───────────────────────────────────────────────────────────────────

async function main() {
  const filter = process.argv[2]
  const all = loadChallenges()
  const targets = filter
    ? all.filter((c) => c.id.includes(filter) || c.slug.includes(filter))
    : all

  console.log(`\ntsch-dojo — bulk solution fetcher`)
  console.log(`Challenges: ${targets.length} | Backend: ${BACKEND_URL}`)
  console.log(GITHUB_TOKEN ? '🔑 Token provided' : '⚠️  No token (60 req/h limit)\n')

  await checkRateLimit()

  let totalImported = 0
  let notFound = 0

  for (const challenge of targets) {
    process.stdout.write(`  #${String(challenge.num).padStart(5, '0')} ${challenge.slug} ... `)

    try {
      const solutions = await fetchIssueSolutions(challenge.num)

      if (solutions.length === 0) {
        process.stdout.write('—\n')
        notFound++
      } else {
        const result = await importSolutions(challenge.id, solutions)
        process.stdout.write(`✓ ${result.inserted} (top 👍 ${solutions[0]?.votes ?? 0})\n`)
        totalImported += result.inserted
      }
    } catch (err) {
      const msg = String(err)
      process.stdout.write(msg.includes('404') ? 'no issue\n' : `✗ ${msg}\n`)
      notFound++
    }

    await sleep(GITHUB_TOKEN ? 400 : 2500)
  }

  console.log(`\n✅ Done: ${totalImported} imported, ${notFound} without solutions.`)
}

main().catch(console.error)
