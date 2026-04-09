import Elysia from 'elysia'
import { cors } from '@elysiajs/cors'
import { challengesPlugin } from './routes/challenges.js'
import { progressPlugin } from './routes/progress.js'
import { aiPlugin } from './routes/ai.js'
import { solutionsPlugin } from './routes/solutions.js'
import { typecheckPlugin } from './routes/typecheck.js'
import { getAllKnowledge } from './knowledge.js'

const PORT = Number(process.env.PORT) || 3001

const app = new Elysia()
  .use(
    cors({
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      methods: ['GET', 'POST', 'OPTIONS'],
    })
  )
  .get('/api/health', () => ({ ok: true }))
  .get('/api/knowledge', () => getAllKnowledge())
  .use(new Elysia({ prefix: '/api' })
    .use(challengesPlugin)
    .use(progressPlugin)
    .use(aiPlugin)
    .use(solutionsPlugin)
    .use(typecheckPlugin)
  )
  .listen(PORT, () => {
    console.log(`[server] Running on http://localhost:${PORT}`)
    console.log(`[server] Questions dir: ${process.env.QUESTIONS_DIR || '../../questions'}`)
  })

export type App = typeof app
