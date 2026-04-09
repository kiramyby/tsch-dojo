import { useState, useMemo } from 'react'
import { useStore } from '../store/useStore'
import { api } from '../api/client'
import type { ChallengeMeta, Difficulty, ChallengeStatus } from '../types'

const DIFFICULTY_ORDER: Difficulty[] = ['warm', 'easy', 'medium', 'hard', 'extreme']
const DIFFICULTY_COLOR: Record<Difficulty, string> = {
  warm: '#4ade80',
  easy: '#60a5fa',
  medium: '#f97316',
  hard: '#f43f5e',
  extreme: '#a855f7',
}
const STATUS_ICON: Record<ChallengeStatus, string> = {
  not_started: '○',
  in_progress: '◐',
  completed: '●',
}

export function ChallengeList() {
  const { challenges, setCurrentChallenge, setView, currentChallengeId } = useStore()
  const [search, setSearch] = useState('')
  const [filterDifficulty, setFilterDifficulty] = useState<Difficulty | 'all'>('all')
  const [filterStatus, setFilterStatus] = useState<ChallengeStatus | 'all'>('all')

  const filtered = useMemo(() => {
    return challenges.filter((c) => {
      const matchSearch =
        !search ||
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.tags.some((t) => t.includes(search.toLowerCase()))
      const matchDiff = filterDifficulty === 'all' || c.difficulty === filterDifficulty
      const matchStatus = filterStatus === 'all' || c.progress.status === filterStatus
      return matchSearch && matchDiff && matchStatus
    })
  }, [challenges, search, filterDifficulty, filterStatus])

  async function openChallenge(c: ChallengeMeta) {
    const detail = await api.challenges.get(c.id)
    setCurrentChallenge(detail)
    setView('challenge')
  }

  const stats = useMemo(() => ({
    total: challenges.length,
    completed: challenges.filter((c) => c.progress.status === 'completed').length,
    inProgress: challenges.filter((c) => c.progress.status === 'in_progress').length,
  }), [challenges])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#0f0f13' }}>
      {/* Header */}
      <div style={{ padding: '16px', borderBottom: '1px solid #1e1e2e' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h2 style={{ color: '#cdd6f4', fontSize: 16, fontWeight: 600 }}>Challenges</h2>
          <span style={{ color: '#6c7086', fontSize: 12 }}>
            {stats.completed}/{stats.total} done
          </span>
        </div>

        {/* Search */}
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title / tag..."
          style={{
            width: '100%', padding: '6px 10px', background: '#1e1e2e',
            border: '1px solid #313244', borderRadius: 6, color: '#cdd6f4',
            fontSize: 13, marginBottom: 8, outline: 'none',
          }}
        />

        {/* Difficulty filter */}
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 6 }}>
          {(['all', ...DIFFICULTY_ORDER] as const).map((d) => (
            <button
              key={d}
              onClick={() => setFilterDifficulty(d)}
              style={{
                padding: '2px 8px', borderRadius: 4, fontSize: 11, cursor: 'pointer',
                border: '1px solid',
                borderColor: filterDifficulty === d ? (d === 'all' ? '#cdd6f4' : DIFFICULTY_COLOR[d as Difficulty]) : '#313244',
                background: filterDifficulty === d ? (d === 'all' ? '#313244' : DIFFICULTY_COLOR[d as Difficulty] + '22') : 'transparent',
                color: d === 'all' ? '#cdd6f4' : DIFFICULTY_COLOR[d as Difficulty],
              }}
            >
              {d}
            </button>
          ))}
        </div>

        {/* Status filter */}
        <div style={{ display: 'flex', gap: 4 }}>
          {(['all', 'not_started', 'in_progress', 'completed'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              style={{
                padding: '2px 8px', borderRadius: 4, fontSize: 11, cursor: 'pointer',
                border: '1px solid',
                borderColor: filterStatus === s ? '#89b4fa' : '#313244',
                background: filterStatus === s ? '#89b4fa22' : 'transparent',
                color: '#a6adc8',
              }}
            >
              {s === 'all' ? 'all' : STATUS_ICON[s]} {s === 'not_started' ? 'new' : s === 'in_progress' ? 'wip' : s === 'completed' ? 'done' : ''}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
        {filtered.map((c) => (
          <button
            key={c.id}
            onClick={() => openChallenge(c)}
            style={{
              display: 'flex', alignItems: 'center', width: '100%',
              padding: '8px 16px', background: currentChallengeId === c.id ? '#1e1e2e' : 'transparent',
              border: 'none', cursor: 'pointer', textAlign: 'left',
              borderLeft: currentChallengeId === c.id ? `2px solid ${DIFFICULTY_COLOR[c.difficulty]}` : '2px solid transparent',
              transition: 'background 0.1s',
            }}
            onMouseEnter={(e) => {
              if (currentChallengeId !== c.id)
                (e.currentTarget as HTMLButtonElement).style.background = '#161622'
            }}
            onMouseLeave={(e) => {
              if (currentChallengeId !== c.id)
                (e.currentTarget as HTMLButtonElement).style.background = 'transparent'
            }}
          >
            <span style={{ color: '#6c7086', fontSize: 11, width: 22, flexShrink: 0 }}>
              {STATUS_ICON[c.progress.status]}
            </span>
            <span style={{ color: '#6c7086', fontSize: 10, width: 36, flexShrink: 0 }}>
              #{String(c.num).padStart(4, '0')}
            </span>
            <span style={{ flex: 1, color: '#cdd6f4', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {c.title}
            </span>
            <span style={{
              color: DIFFICULTY_COLOR[c.difficulty], fontSize: 10,
              padding: '1px 5px', borderRadius: 3,
              background: DIFFICULTY_COLOR[c.difficulty] + '18',
              flexShrink: 0, marginLeft: 6,
            }}>
              {c.difficulty[0].toUpperCase()}
            </span>
          </button>
        ))}
        {filtered.length === 0 && (
          <div style={{ padding: 20, textAlign: 'center', color: '#6c7086', fontSize: 13 }}>
            No challenges found
          </div>
        )}
      </div>
    </div>
  )
}
