import Elysia, { t } from 'elysia'
import db from '../db/index.js'

export const solutionsPlugin = new Elysia({ prefix: '/solutions' })
  .get(
    '/:id',
    ({ params: { id } }) =>
      db
        .query(
          'SELECT id, code, author, url, votes FROM solutions WHERE challenge_id = ? ORDER BY votes DESC LIMIT 10'
        )
        .all(id),
    { params: t.Object({ id: t.String() }) }
  )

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
