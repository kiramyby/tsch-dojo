/**
 * Fetch community solutions from GitHub via search API.
 * Searches for TypeScript files in popular type-challenges solution repos.
 *
 * Usage: GITHUB_TOKEN=xxx tsx src/scripts/fetch-solutions.ts [challenge-id]
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const GITHUB_TOKEN = process.env.GITHUB_TOKEN
const API_BASE = 'https://api.github.com'

const headers: Record<string, string> = {
  Accept: 'application/vnd.github.v3+json',
  'User-Agent': 'type-challenges-practice',
}
if (GITHUB_TOKEN) headers['Authorization'] = `Bearer ${GITHUB_TOKEN}`

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

async function ghFetch(url: string) {
  const res = await fetch(url, { headers })
  if (res.status === 403) {
    console.warn('Rate limited, sleeping 60s...')
    await sleep(60000)
    return ghFetch(url)
  }
  if (!res.ok) throw new Error(`GitHub API ${res.status}: ${url}`)
  return res.json()
}

interface ChallengeInfo {
  id: string
  num: number
  difficulty: string
  slug: string
}

function parseChallenges(questionsDir: string): ChallengeInfo[] {
  return fs
    .readdirSync(questionsDir)
    .filter((d) => /^\d+-\w+-/.test(d))
    .map((d) => {
      const [numStr, difficulty, ...slugParts] = d.split('-')
      return { id: d, num: parseInt(numStr, 10), difficulty, slug: slugParts.join('-') }
    })
    .sort((a, b) => a.num - b.num)
}

/**
 * Search GitHub for solution files by querying the type-challenges discussions
 * and known solution repositories.
 *
 * Strategy: Search for files matching the challenge number in known repos.
 */
async function fetchSolutionsForChallenge(
  challenge: ChallengeInfo,
  backendUrl: string
): Promise<void> {
  const query = `${challenge.num} ${challenge.slug} typescript type language:TypeScript`

  try {
    // Search code on GitHub
    const searchUrl = `${API_BASE}/search/code?q=${encodeURIComponent(
      `${challenge.slug} in:path type-challenges language:TypeScript`
    )}&per_page=10&sort=indexed`

    const data = (await ghFetch(searchUrl)) as {
      items: Array<{
        html_url: string
        url: string
        repository: { full_name: string; stargazers_count?: number }
      }>
    }

    const solutions: Array<{ code: string; author: string; url: string; votes: number }> = []

    for (const item of (data.items || []).slice(0, 5)) {
      try {
        const rawUrl = item.url
          .replace('https://api.github.com/repos', 'https://raw.githubusercontent.com')
          .replace('/contents/', '/')

        const res = await fetch(rawUrl)
        if (!res.ok) continue
        const code = await res.text()

        // Only include if it looks like a type solution (not just any TS file)
        if (!code.includes('type ') && !code.includes('interface ')) continue
        if (code.length > 5000) continue // Skip huge files

        solutions.push({
          code: code.trim(),
          author: item.repository.full_name,
          url: item.html_url,
          votes: 0,
        })
      } catch {
        // Skip this item
      }
    }

    if (solutions.length > 0) {
      const res = await fetch(`${backendUrl}/api/solutions/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: challenge.id, solutions }),
      })
      const result = (await res.json()) as { inserted: number }
      console.log(`  ${challenge.id}: imported ${result.inserted} solutions`)
    } else {
      console.log(`  ${challenge.id}: no solutions found`)
    }
  } catch (err) {
    console.error(`  ${challenge.id}: error - ${err}`)
  }
}

async function main() {
  const questionsDir =
    process.env.QUESTIONS_DIR ||
    path.join(__dirname, '../../../../questions')

  const backendUrl = process.env.BACKEND_URL || 'http://localhost:3001'
  const targetId = process.argv[2] // Optional: fetch for specific challenge

  if (!fs.existsSync(questionsDir)) {
    console.error(`Questions dir not found: ${questionsDir}`)
    process.exit(1)
  }

  const challenges = parseChallenges(questionsDir)
  const targets = targetId ? challenges.filter((c) => c.id.includes(targetId)) : challenges

  console.log(`Fetching solutions for ${targets.length} challenges...`)
  console.log(GITHUB_TOKEN ? 'Using GitHub token' : 'No token - rate limits apply')

  for (const challenge of targets) {
    await fetchSolutionsForChallenge(challenge, backendUrl)
    await sleep(1500) // Respect rate limits
  }

  console.log('Done.')
}

main().catch(console.error)
