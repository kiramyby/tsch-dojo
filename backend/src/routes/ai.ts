import Elysia, { t } from 'elysia'
import OpenAI from 'openai'
import db from '../db/index.js'
import { getKnowledgeForTags } from '../knowledge.js'

const client = new OpenAI({
  apiKey: process.env.SILICONFLOW_API_KEY,
  baseURL: 'https://api.siliconflow.cn/v1',
})

const MODEL = 'Pro/moonshotai/Kimi-K2.5'

const SYSTEM_PROMPT = `You are an expert TypeScript type system tutor helping a developer practice advanced TypeScript type challenges.

Your role:
- Give Socratic hints — guide thinking without revealing the answer
- Explain TypeScript type system concepts clearly with minimal examples
- Reference official TypeScript docs/behavior accurately
- Be concise. The developer wants to think, not be spoonfed.

When giving hints:
- Point to the key TypeScript feature needed (e.g., "Have you considered conditional types with infer?")
- Ask guiding questions to redirect thinking
- NEVER write the complete solution unless explicitly asked for explanation after solving

Always respond in the same language the user uses (Chinese or English).`

function sseStream(
  gen: (controller: ReadableStreamDefaultController) => Promise<void>
): Response {
  const enc = new TextEncoder()
  return new Response(
    new ReadableStream({
      async start(controller) {
        try {
          await gen(controller)
        } finally {
          controller.close()
        }
      },
    }),
    {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    }
  )
}

function send(
  controller: ReadableStreamDefaultController,
  enc: TextEncoder,
  data: object
) {
  controller.enqueue(enc.encode(`data: ${JSON.stringify(data)}\n\n`))
}

export const aiPlugin = new Elysia({ prefix: '/ai' })
  .post(
    '/hint',
    async ({ body }) => {
      const { challengeId, title, difficulty, tags, template, testCases, currentCode, question } =
        body
      const knowledge = getKnowledgeForTags(tags)
      const enc = new TextEncoder()

      const userMessage = question
        ? `${question}\n\nMy current code:\n\`\`\`typescript\n${currentCode}\n\`\`\``
        : `I'm stuck on the "${title}" (${difficulty}) TypeScript challenge.

Challenge template:
\`\`\`typescript
${template}
\`\`\`

Test cases:
\`\`\`typescript
${testCases}
\`\`\`

My current attempt:
\`\`\`typescript
${currentCode || '(empty)'}
\`\`\`

Please give me a hint to guide my thinking without revealing the solution.`

      return sseStream(async (controller) => {
        try {
          const stream = await client.chat.completions.create({
            model: MODEL,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...(knowledge
                ? [
                    { role: 'user' as const, content: `Relevant TypeScript concepts:\n${knowledge}` },
                    { role: 'assistant' as const, content: 'Understood.' },
                  ]
                : []),
              { role: 'user', content: userMessage },
            ],
            stream: true,
            max_tokens: 800,
            temperature: 0.4,
          })

          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content ?? ''
            if (content) send(controller, enc, { content })
          }

          db.run('INSERT INTO hints (challenge_id, type, content) VALUES (?, ?, ?)', [
            challengeId,
            'hint',
            'streamed',
          ])
        } catch (err) {
          send(controller, enc, { error: String(err) })
        }

        controller.enqueue(enc.encode('data: [DONE]\n\n'))
      })
    },
    {
      body: t.Object({
        challengeId: t.String(),
        title: t.String(),
        difficulty: t.String(),
        tags: t.Array(t.String()),
        template: t.String(),
        testCases: t.String(),
        currentCode: t.String(),
        question: t.Optional(t.String()),
      }),
    }
  )

  .post(
    '/explain',
    async ({ body }) => {
      const {
        challengeId, title, difficulty, tags,
        template, testCases, userCode, communityCode,
      } = body
      const knowledge = getKnowledgeForTags(tags)
      const enc = new TextEncoder()

      const userMessage = `The developer just solved "${title}" (${difficulty}).

Their solution:
\`\`\`typescript
${userCode}
\`\`\`

${communityCode ? `A community reference solution:\n\`\`\`typescript\n${communityCode}\n\`\`\`\n` : ''}
Please provide:
1. **Why their solution works** — explain the key type mechanics
2. **Alternative approaches** — if any are more idiomatic or elegant
3. **Related concepts to explore** — what to learn next based on this challenge
4. **Edge cases or gotchas** — anything subtle in the TypeScript type system relevant here

Be educational and concise.`

      return sseStream(async (controller) => {
        try {
          const stream = await client.chat.completions.create({
            model: MODEL,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...(knowledge
                ? [
                    { role: 'user' as const, content: `Relevant TypeScript concepts:\n${knowledge}` },
                    { role: 'assistant' as const, content: 'Got it.' },
                  ]
                : []),
              { role: 'user', content: userMessage },
            ],
            stream: true,
            max_tokens: 1200,
            temperature: 0.5,
          })

          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content ?? ''
            if (content) send(controller, enc, { content })
          }

          db.run('INSERT INTO hints (challenge_id, type, content) VALUES (?, ?, ?)', [
            challengeId,
            'explain',
            'streamed',
          ])
        } catch (err) {
          send(controller, enc, { error: String(err) })
        }

        controller.enqueue(enc.encode('data: [DONE]\n\n'))
      })
    },
    {
      body: t.Object({
        challengeId: t.String(),
        title: t.String(),
        difficulty: t.String(),
        tags: t.Array(t.String()),
        template: t.String(),
        testCases: t.String(),
        userCode: t.String(),
        communityCode: t.Optional(t.String()),
      }),
    }
  )

  .get(
    '/:id/hints',
    ({ params: { id } }) =>
      db
        .query(
          "SELECT id, type, content, created_at FROM hints WHERE challenge_id = ? AND type = 'hint' ORDER BY created_at DESC LIMIT 5"
        )
        .all(id),
    { params: t.Object({ id: t.String() }) }
  )
