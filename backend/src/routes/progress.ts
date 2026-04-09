import Elysia, { t } from 'elysia'
import db from '../db/index.js'

export const progressPlugin = new Elysia({ prefix: '/progress' })
  .get('/stats', () => {
    const completed = (
      db.query("SELECT COUNT(*) as count FROM progress WHERE status = 'completed'").get() as {
        count: number
      }
    ).count
    const inProgress = (
      db.query("SELECT COUNT(*) as count FROM progress WHERE status = 'in_progress'").get() as {
        count: number
      }
    ).count
    const totalTime = (
      db.query('SELECT SUM(time_spent) as total FROM progress').get() as {
        total: number | null
      }
    ).total ?? 0
    const totalAttempts = (
      db.query('SELECT SUM(attempts) as total FROM progress').get() as {
        total: number | null
      }
    ).total ?? 0
    const recentActivity = db
      .query(
        'SELECT challenge_id, status, attempts, time_spent, updated_at FROM progress ORDER BY updated_at DESC LIMIT 10'
      )
      .all()

    return {
      completed,
      inProgress,
      totalTimeSeconds: totalTime,
      totalAttempts,
      recentActivity,
    }
  })

  .get('/', () =>
    db
      .query(
        'SELECT challenge_id, status, attempts, time_spent, completed_at, updated_at FROM progress ORDER BY updated_at DESC'
      )
      .all()
  )

  .post(
    '/:id',
    ({ params: { id }, body }) => {
      const { status, timeSpent, code, passed, errors } = body
      const existing = db
        .query('SELECT attempts, time_spent FROM progress WHERE challenge_id = ?')
        .get(id) as { attempts: number; time_spent: number } | null

      const now = new Date().toISOString()

      if (!existing) {
        db.run(
          `INSERT INTO progress (challenge_id, status, attempts, time_spent, last_code, completed_at, created_at, updated_at)
           VALUES (?, ?, 1, ?, ?, ?, ?, ?)`,
          [id, status ?? 'in_progress', timeSpent ?? 0, code ?? null, status === 'completed' ? now : null, now, now]
        )
      } else {
        const newAttempts = passed !== undefined ? existing.attempts + 1 : existing.attempts
        db.run(
          `UPDATE progress
           SET status = COALESCE(?, status),
               attempts = ?,
               time_spent = time_spent + ?,
               last_code = COALESCE(?, last_code),
               completed_at = CASE WHEN ? = 'completed' THEN ? ELSE completed_at END,
               updated_at = ?
           WHERE challenge_id = ?`,
          [status ?? null, newAttempts, timeSpent ?? 0, code ?? null, status ?? '', now, now, id]
        )
      }

      if (code !== undefined) {
        db.run(
          'INSERT INTO submissions (challenge_id, code, passed, errors, time_spent) VALUES (?, ?, ?, ?, ?)',
          [id, code, passed ? 1 : 0, errors ?? null, timeSpent ?? 0]
        )
      }

      return db.query('SELECT * FROM progress WHERE challenge_id = ?').get(id)
    },
    {
      params: t.Object({ id: t.String() }),
      body: t.Object({
        status: t.Optional(t.String()),
        timeSpent: t.Optional(t.Number()),
        code: t.Optional(t.String()),
        passed: t.Optional(t.Boolean()),
        errors: t.Optional(t.String()),
      }),
    }
  )

  .get(
    '/:id/submissions',
    ({ params: { id } }) =>
      db
        .query(
          'SELECT id, passed, errors, time_spent, submitted_at FROM submissions WHERE challenge_id = ? ORDER BY submitted_at DESC LIMIT 20'
        )
        .all(id),
    { params: t.Object({ id: t.String() }) }
  )
