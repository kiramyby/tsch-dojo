/**
 * Fetch community solutions from a type-challenges GitHub Issue on demand.
 * Issue number = challenge number (e.g. challenge #4 → Issue #4).
 */

const REPO = 'type-challenges/type-challenges'
const GH_API = 'https://api.github.com'

interface IssueComment {
  html_url: string
  body: string
  user: { login: string }
  reactions: {
    '+1': number
    heart: number
    hooray: number
    rocket: number
    eyes: number
  }
}

export interface FetchedSolution {
  code: string
  author: string
  url: string
  votes: number
}

function headers() {
  const token = process.env.GITHUB_TOKEN
  return {
    Accept: 'application/vnd.github.squirrel-girl-preview+json',
    'User-Agent': 'tsch-dojo',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

async function getComments(issueNum: number): Promise<IssueComment[]> {
  const all: IssueComment[] = []
  let page = 1

  while (true) {
    const res = await fetch(
      `${GH_API}/repos/${REPO}/issues/${issueNum}/comments?per_page=100&page=${page}`,
      { headers: headers() }
    )
    if (res.status === 404) return []
    if (!res.ok) throw new Error(`GitHub ${res.status}`)

    const batch = (await res.json()) as IssueComment[]
    all.push(...batch)
    if (batch.length < 100) break
    page++
  }

  return all
}

function reactionScore(c: IssueComment): number {
  const r = c.reactions
  return r['+1'] * 2 + r.heart * 2 + r.hooray + r.rocket + r.eyes * 0.5
}

function extractCode(body: string): string | null {
  // Fenced code blocks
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

export async function fetchIssueSolutions(issueNum: number): Promise<FetchedSolution[]> {
  const comments = await getComments(issueNum)
  if (comments.length === 0) return []

  const ranked = comments
    .map((c) => ({ c, score: reactionScore(c) }))
    .sort((a, b) => b.score - a.score)

  const solutions: FetchedSolution[] = []
  const seen = new Set<string>()

  for (const { c, score } of ranked) {
    const code = extractCode(c.body)
    if (!code) continue

    const key = code.slice(0, 80)
    if (seen.has(key)) continue
    seen.add(key)

    const refs = extractReferences(c.body)
    solutions.push({
      code: refs.length
        ? `${code}\n\n// References:\n${refs.map((r) => `// ${r}`).join('\n')}`
        : code,
      author: c.user.login,
      url: c.html_url,
      votes: Math.round(score),
    })

    if (solutions.length >= 5) break
  }

  return solutions
}
