import { Database } from 'bun:sqlite'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, '../../data')

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
}

const db = new Database(path.join(DATA_DIR, 'progress.db'), { create: true })

db.run('PRAGMA journal_mode = WAL')
db.run('PRAGMA foreign_keys = ON')

db.run(`
  CREATE TABLE IF NOT EXISTS progress (
    challenge_id   TEXT PRIMARY KEY,
    status         TEXT NOT NULL DEFAULT 'not_started',
    attempts       INTEGER NOT NULL DEFAULT 0,
    time_spent     INTEGER NOT NULL DEFAULT 0,
    last_code      TEXT,
    completed_at   TEXT,
    created_at     TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
  )
`)

db.run(`
  CREATE TABLE IF NOT EXISTS submissions (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    challenge_id   TEXT NOT NULL,
    code           TEXT NOT NULL,
    passed         INTEGER NOT NULL DEFAULT 0,
    errors         TEXT,
    time_spent     INTEGER NOT NULL DEFAULT 0,
    submitted_at   TEXT NOT NULL DEFAULT (datetime('now'))
  )
`)

db.run(`
  CREATE TABLE IF NOT EXISTS solutions (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    challenge_id   TEXT NOT NULL,
    code           TEXT NOT NULL,
    author         TEXT,
    url            TEXT,
    votes          INTEGER NOT NULL DEFAULT 0,
    refs           TEXT,
    fetched_at     TEXT NOT NULL DEFAULT (datetime('now'))
  )
`)
// Migration: add references column if it doesn't exist yet
try { db.run('ALTER TABLE solutions ADD COLUMN refs TEXT') } catch { /* already exists */ }

db.run(`
  CREATE TABLE IF NOT EXISTS hints (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    challenge_id   TEXT NOT NULL,
    type           TEXT NOT NULL,
    content        TEXT NOT NULL,
    created_at     TEXT NOT NULL DEFAULT (datetime('now'))
  )
`)

db.run(`CREATE INDEX IF NOT EXISTS idx_submissions_challenge ON submissions(challenge_id)`)
db.run(`CREATE INDEX IF NOT EXISTS idx_solutions_challenge ON solutions(challenge_id)`)
db.run(`CREATE INDEX IF NOT EXISTS idx_hints_challenge ON hints(challenge_id)`)

export default db
