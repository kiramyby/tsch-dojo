import Elysia from 'elysia'
import { t } from 'elysia'
import fs from 'fs'
import path from 'path'
import yaml from 'js-yaml'
import { marked } from 'marked'
import db from '../db/index.js'

const QUESTIONS_DIR = process.env.QUESTIONS_DIR || path.join(process.cwd(), '../../questions')

interface ChallengeInfo {
  title: string
  difficulty: 'warm' | 'easy' | 'medium' | 'hard' | 'extreme'
  author?: { name: string; github?: string }
  tags?: string | string[]
  related?: number | number[]
}

function readChallenge(dirName: string) {
  const dirPath = path.join(QUESTIONS_DIR, dirName)
  const match = dirName.match(/^(\d+)-(\w+)-(.+)$/)
  if (!match) return null
  const [, numStr, difficulty, slug] = match

  try {
    const info = yaml.load(
      fs.readFileSync(path.join(dirPath, 'info.yml'), 'utf-8')
    ) as ChallengeInfo

    return {
      id: dirName,
      num: parseInt(numStr, 10),
      slug,
      difficulty: (info.difficulty || difficulty) as ChallengeInfo['difficulty'],
      title: info.title || slug,
      tags: info.tags ? String(info.tags).split(',').map((t) => t.trim()) : [],
      related: info.related
        ? Array.isArray(info.related)
          ? info.related
          : [info.related]
        : [],
      author: info.author,
    }
  } catch {
    return null
  }
}

export const challengesPlugin = new Elysia({ prefix: '/challenges' })
  .get('/', () => {
    const dirs = fs
      .readdirSync(QUESTIONS_DIR)
      .filter((d) => fs.statSync(path.join(QUESTIONS_DIR, d)).isDirectory())

    const challenges = dirs
      .map(readChallenge)
      .filter(Boolean)
      .sort((a, b) => a!.num - b!.num)

    const progressRows = db
      .query(
        'SELECT challenge_id, status, attempts, time_spent, completed_at FROM progress'
      )
      .all() as Array<{
      challenge_id: string
      status: string
      attempts: number
      time_spent: number
      completed_at: string | null
    }>

    const progressMap = Object.fromEntries(progressRows.map((r) => [r.challenge_id, r]))

    return challenges.map((c) => ({
      ...c,
      progress: progressMap[c!.id] || {
        status: 'not_started',
        attempts: 0,
        time_spent: 0,
        completed_at: null,
      },
    }))
  })

  .get(
    '/:id',
    ({ params: { id }, error }) => {
      const dirPath = path.join(QUESTIONS_DIR, id)
      if (!fs.existsSync(dirPath)) return error(404, 'Challenge not found')

      const meta = readChallenge(id)
      if (!meta) return error(404, 'Invalid challenge')

      const template = fs.readFileSync(path.join(dirPath, 'template.ts'), 'utf-8')
      const testCases = fs.readFileSync(path.join(dirPath, 'test-cases.ts'), 'utf-8')

      let readme = ''
      for (const rp of ['README.md', 'README.en.md', 'README.zh-CN.md']) {
        const full = path.join(dirPath, rp)
        if (fs.existsSync(full)) {
          readme = String(marked(fs.readFileSync(full, 'utf-8')))
          break
        }
      }

      const progress = db
        .query(
          'SELECT status, attempts, time_spent, last_code, completed_at FROM progress WHERE challenge_id = ?'
        )
        .get(id) as {
        status: string
        attempts: number
        time_spent: number
        last_code: string | null
        completed_at: string | null
      } | null

      return {
        ...meta,
        template,
        testCases,
        readme,
        progress: progress || {
          status: 'not_started',
          attempts: 0,
          time_spent: 0,
          last_code: null,
          completed_at: null,
        },
      }
    },
    { params: t.Object({ id: t.String() }) }
  )
