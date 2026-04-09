export type Difficulty = 'warm' | 'easy' | 'medium' | 'hard' | 'extreme'
export type ChallengeStatus = 'not_started' | 'in_progress' | 'completed'

export interface ChallengeProgress {
  status: ChallengeStatus
  attempts: number
  time_spent: number // seconds
  completed_at: string | null
}

export interface ChallengeMeta {
  id: string
  num: number
  slug: string
  difficulty: Difficulty
  title: string
  tags: string[]
  related: number[]
  author?: { name: string; github?: string }
  progress: ChallengeProgress
}

export interface ChallengeDetail extends ChallengeMeta {
  template: string
  testCases: string
  readme: string
  progress: ChallengeProgress & { last_code: string | null }
}

export interface TypeCheckError {
  file: string
  line: number
  col: number
  message: string
  code: number
}

export interface TypeCheckResult {
  passed: boolean
  errors: TypeCheckError[]
}

export interface CommunitySolution {
  id: number
  code: string
  author: string | null
  url: string | null
  votes: number
  refs: string | null  // JSON-encoded string[]
}

export interface KnowledgeTopic {
  title: string
  description: string
  syntax: string
  examples: string[]
  links: string[]
  tags: string[]
}

export interface Submission {
  id: number
  passed: boolean
  errors: string | null
  time_spent: number
  submitted_at: string
}
