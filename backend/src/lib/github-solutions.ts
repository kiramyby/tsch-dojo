/**
 * Fetch community solutions from type-challenges GitHub Issues.
 * Each solution is an issue labeled with the challenge number (e.g. label "13").
 * Sorted by reactions descending via the GitHub Search API.
 */

const REPO = 'type-challenges/type-challenges'
const GH_API = 'https://api.github.com'

interface SearchIssue {
  html_url: string
  body: string
  user: { login: string }
  reactions: {
    total_count: number
    '+1': number
    heart: number
    hooray: number
    rocket: number
    eyes: number
  }
}

interface SearchResult {
  items: SearchIssue[]
}

export interface FetchedSolution {
  code: string
  author: string
  url: string
  votes: number
  references: string[]
}

function headers() {
  const token = process.env.GITHUB_TOKEN
  return {
    Accept: 'application/vnd.github.squirrel-girl-preview+json',
    'User-Agent': 'tsch-dojo',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

function reactionScore(r: SearchIssue['reactions']): number {
  return r['+1'] * 2 + r.heart * 2 + r.hooray + r.rocket + r.eyes * 0.5
}

function extractCode(body: string): string | null {
  const match = body.match(/```(?:typescript|ts)\s*\n([\s\S]*?)```/)
  if (match) {
    const code = match[1].trim()
    if (code.length > 5 && code.length < 10_000) return code
  }
  return null
}

function extractReferences(body: string): string[] {
  const useful = ['typescriptlang.org', 'stackoverflow.com', 'juejin.cn', 'zhuanlan.zhihu.com', 'dev.to', 'medium.com']
  const skip = ['github.com/type-challenges', 'avatars.', '.png', '.jpg', '.svg']
  const seen = new Set<string>()
  const refs: string[] = []

  for (const m of body.matchAll(/https?:\/\/[^\s)>\]"',]+/g)) {
    const url = m[0].replace(/[.)]+$/, '')
    if (seen.has(url)) continue
    seen.add(url)
    if (useful.some((d) => url.includes(d)) && !skip.some((s) => url.includes(s))) {
      refs.push(url)
    }
  }

  return refs.slice(0, 4)
}

export async function fetchIssueSolutions(challengeNum: number): Promise<FetchedSolution[]> {
  // Search for issues labeled with the challenge number, sorted by reactions
  const query = encodeURIComponent(`is:issue repo:${REPO} label:${challengeNum}`)
  const url = `${GH_API}/search/issues?q=${query}&sort=reactions&order=desc&per_page=20`

  const res = await fetch(url, { headers: headers() })
  if (!res.ok) throw new Error(`GitHub search ${res.status}: ${await res.text()}`)

  const data = (await res.json()) as SearchResult
  if (!data.items?.length) return []

  const solutions: FetchedSolution[] = []
  const seen = new Set<string>()

  for (const issue of data.items) {
    if (!issue.body) continue

    const code = extractCode(issue.body)
    if (!code) continue

    const key = code.slice(0, 80)
    if (seen.has(key)) continue
    seen.add(key)

    solutions.push({
      code,
      author: issue.user.login,
      url: issue.html_url,
      votes: Math.round(reactionScore(issue.reactions)),
      references: extractReferences(issue.body),
    })

    if (solutions.length >= 3) break
  }

  return solutions
}
