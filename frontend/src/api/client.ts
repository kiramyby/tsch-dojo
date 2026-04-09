import type {
  ChallengeMeta,
  ChallengeDetail,
  TypeCheckResult,
  CommunitySolution,
  KnowledgeTopic,
  Submission,
} from '../types'

const BASE = '/api'

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`)
  return res.json() as Promise<T>
}

async function del<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { method: 'DELETE' })
  if (!res.ok) throw new Error(`DELETE ${path} failed: ${res.status}`)
  return res.json() as Promise<T>
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`POST ${path} failed: ${res.status}`)
  return res.json() as Promise<T>
}

export const api = {
  challenges: {
    list: () => get<ChallengeMeta[]>('/challenges'),
    get: (id: string) => get<ChallengeDetail>(`/challenges/${id}`),
  },

  progress: {
    all: () => get<ChallengeMeta['progress'][]>('/progress'),
    update: (
      id: string,
      data: {
        status?: string
        timeSpent?: number
        code?: string
        passed?: boolean
        errors?: string
      }
    ) => post<ChallengeMeta['progress']>(`/progress/${id}`, data),
    submissions: (id: string) => get<Submission[]>(`/progress/${id}/submissions`),
    stats: () =>
      get<{
        total: number
        completed: number
        inProgress: number
        notStarted: number
        totalTimeSeconds: number
        totalAttempts: number
        recentActivity: Array<{
          challenge_id: string
          status: string
          attempts: number
          time_spent: number
          updated_at: string
        }>
      }>('/progress/stats'),
  },

  typecheck: {
    run: (code: string, testCases: string) =>
      post<TypeCheckResult>('/typecheck', { code, testCases }),
  },

  solutions: {
    get: (id: string) => get<CommunitySolution[]>(`/solutions/${id}`),
    flush: (id: string) => del<CommunitySolution[]>(`/solutions/${id}/cache`),
    vote: (solutionId: number) => post<{ ok: boolean }>(`/solutions/${solutionId}/vote`, {}),
  },

  knowledge: {
    all: () => get<KnowledgeTopic[]>('/knowledge'),
  },

  ai: {
    streamHint: (
      body: {
        challengeId: string
        title: string
        difficulty: string
        tags: string[]
        template: string
        testCases: string
        currentCode: string
        question?: string
      },
      onChunk: (text: string) => void,
      onDone: () => void,
      onError: (err: string) => void
    ) => {
      const ctrl = new AbortController()

      fetch(`${BASE}/ai/hint`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      })
        .then((res) => {
          const reader = res.body!.getReader()
          const decoder = new TextDecoder()

          function read() {
            reader.read().then(({ done, value }) => {
              if (done) return
              const text = decoder.decode(value)
              for (const line of text.split('\n')) {
                if (!line.startsWith('data: ')) continue
                const data = line.slice(6)
                if (data === '[DONE]') { onDone(); return }
                try {
                  const parsed = JSON.parse(data) as { content?: string; error?: string }
                  if (parsed.error) { onError(parsed.error); return }
                  if (parsed.content) onChunk(parsed.content)
                } catch {}
              }
              read()
            })
          }
          read()
        })
        .catch((err) => {
          if (err.name !== 'AbortError') onError(String(err))
        })

      return () => ctrl.abort()
    },

    streamExplain: (
      body: {
        challengeId: string
        title: string
        difficulty: string
        tags: string[]
        template: string
        testCases: string
        userCode: string
        communityCode?: string
      },
      onChunk: (text: string) => void,
      onDone: () => void,
      onError: (err: string) => void
    ) => {
      const ctrl = new AbortController()

      fetch(`${BASE}/ai/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      })
        .then((res) => {
          const reader = res.body!.getReader()
          const decoder = new TextDecoder()

          function read() {
            reader.read().then(({ done, value }) => {
              if (done) return
              const text = decoder.decode(value)
              for (const line of text.split('\n')) {
                if (!line.startsWith('data: ')) continue
                const data = line.slice(6)
                if (data === '[DONE]') { onDone(); return }
                try {
                  const parsed = JSON.parse(data) as { content?: string; error?: string }
                  if (parsed.error) { onError(parsed.error); return }
                  if (parsed.content) onChunk(parsed.content)
                } catch {}
              }
              read()
            })
          }
          read()
        })
        .catch((err) => {
          if (err.name !== 'AbortError') onError(String(err))
        })

      return () => ctrl.abort()
    },
  },
}
