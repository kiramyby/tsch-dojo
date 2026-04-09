import Elysia, { t } from 'elysia'
import db from '../db/index.js'
import { fetchIssueSolutions } from '../lib/github-solutions.js'

// Cache TTL: re-fetch if older than 7 days
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000

function challengeNum(id: string): number {
  return parseInt(id.split('-')[0], 10)
}

function cacheAge(id: string): number {
  const row = db
    .query("SELECT fetched_at FROM solutions WHERE challenge_id = ? ORDER BY fetched_at DESC LIMIT 1")
    .get(id) as { fetched_at: string } | null
  if (!row) return Infinity
  return Date.now() - new Date(row.fetched_at).getTime()
}

function storeSolutions(id: string, solutions: Awaited<ReturnType<typeof fetchIssueSolutions>>) {
  // Clear stale results before re-inserting
  db.run('DELETE FROM solutions WHERE challenge_id = ?', [id])
  for (const s of solutions) {
    db.run(
      'INSERT INTO solutions (challenge_id, code, author, url, votes, refs) VALUES (?, ?, ?, ?, ?, ?)',
      [id, s.code, s.author, s.url, s.votes, JSON.stringify(s.references)]
    )
  }
}

export const solutionsPlugin = new Elysia({ prefix: '/solutions' })
  .get(
    '/:id',
    async ({ params: { id } }) => {
      // Return from cache if fresh
      if (cacheAge(id) < CACHE_TTL_MS) {
        const cached = db
          .query('SELECT id, code, author, url, votes, refs FROM solutions WHERE challenge_id = ? ORDER BY votes DESC LIMIT 3')
          .all(id)
        if (cached.length > 0) return cached
      }

      // Cache miss or stale — fetch from GitHub Issue
      if (process.env.GITHUB_TOKEN) {
        try {
          const solutions = await fetchIssueSolutions(challengeNum(id))
          if (solutions.length > 0) storeSolutions(id, solutions)
        } catch {
          // Silently fall through — return whatever's in cache
        }
      }

      return db
        .query('SELECT id, code, author, url, votes, refs FROM solutions WHERE challenge_id = ? ORDER BY votes DESC LIMIT 3')
        .all(id)
    },
    { params: t.Object({ id: t.String() }) }
  )

  // Force re-fetch: delete cache and pull fresh from GitHub
  .delete(
    '/:id/cache',
    async ({ params: { id } }) => {
      db.run('DELETE FROM solutions WHERE challenge_id = ?', [id])
      if (process.env.GITHUB_TOKEN) {
        const solutions = await fetchIssueSolutions(challengeNum(id))
        if (solutions.length > 0) storeSolutions(id, solutions)
      }
      return db
        .query('SELECT id, code, author, url, votes, refs FROM solutions WHERE challenge_id = ? ORDER BY votes DESC LIMIT 3')
        .all(id)
    },
    { params: t.Object({ id: t.String() }) }
  )

  // Manual import endpoint (used by the fetch script)
  .post(
    '/import',
    ({ body, error }) => {
      const { challengeId, solutions } = body
      if (!challengeId || !Array.isArray(solutions))
        return error(400, 'Invalid payload')

      for (const s of solutions) {
        db.run(
          'INSERT OR IGNORE INTO solutions (challenge_id, code, author, url, votes) VALUES (?, ?, ?, ?, ?)',
          [challengeId, s.code, s.author ?? null, s.url ?? null, s.votes ?? 0]
        )
      }
      return { inserted: solutions.length }
    },
    {
      body: t.Object({
        challengeId: t.String(),
        solutions: t.Array(
          t.Object({
            code: t.String(),
            author: t.Optional(t.String()),
            url: t.Optional(t.String()),
            votes: t.Optional(t.Number()),
          })
        ),
      }),
    }
  )
