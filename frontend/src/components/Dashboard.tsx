import { useState, useEffect } from 'react'
import { api } from '../api/client'
import { useStore } from '../store/useStore'
import { themes } from '../theme'
import type { Difficulty } from '../types'

const DIFFICULTY_COLOR: Record<Difficulty, string> = {
  warm: '#4ade80',
  easy: '#60a5fa',
  medium: '#f97316',
  hard: '#f43f5e',
  extreme: '#a855f7',
}

function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`
}

export function Dashboard() {
  const { challenges, setView, setCurrentChallenge, appTheme } = useStore()
  const c = themes[appTheme]
  const [stats, setStats] = useState<{
    total: number
    completed: number
    inProgress: number
    notStarted: number
    totalTimeSeconds: number
    totalAttempts: number
    recentActivity: Array<{ challenge_id: string; status: string; attempts: number; time_spent: number; updated_at: string }>
  } | null>(null)

  useEffect(() => {
    api.progress.stats().then(setStats).catch(() => {})
  }, [challenges])

  const byDifficulty = (['warm', 'easy', 'medium', 'hard', 'extreme'] as Difficulty[]).map((d) => {
    const group = challenges.filter((ch) => ch.difficulty === d)
    const done = group.filter((ch) => ch.progress.status === 'completed').length
    return { difficulty: d, total: group.length, done }
  })

  // Recommend next challenge: first not_started after current progress level
  const nextChallenge = challenges.find((ch) => ch.progress.status === 'not_started') ?? null
  const resumeChallenge = challenges.find((ch) => ch.progress.status === 'in_progress') ?? null

  async function openChallenge(id: string) {
    const detail = await api.challenges.get(id)
    setCurrentChallenge(detail)
    setView('challenge')
  }

  const completionPct = challenges.length > 0
    ? Math.round(((stats?.completed ?? 0) / challenges.length) * 100)
    : 0

  return (
    <div style={{ padding: '24px 28px', overflowY: 'auto', height: '100%', background: c.bgPage, color: c.textPrimary }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Type Challenges Practice</h1>
      <p style={{ color: c.textMuted, fontSize: 13, marginBottom: 28 }}>
        Master the TypeScript type system, one challenge at a time.
      </p>

      {/* Progress overview */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24,
      }}>
        {[
          { label: 'Completed', value: stats?.completed ?? 0, color: c.green },
          { label: 'In Progress', value: stats?.inProgress ?? 0, color: c.yellow },
          { label: 'Total Time', value: formatTime(stats?.totalTimeSeconds ?? 0), color: c.blue },
          { label: 'Attempts', value: stats?.totalAttempts ?? 0, color: c.purple },
        ].map(({ label, value, color }) => (
          <div key={label} style={{
            background: c.bgSurface, borderRadius: 10, padding: '16px',
            border: `1px solid ${c.border}`,
          }}>
            <div style={{ color, fontSize: 24, fontWeight: 700, marginBottom: 4 }}>{value}</div>
            <div style={{ color: c.textMuted, fontSize: 12 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Overall progress bar */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: 13, color: c.textSecondary }}>Overall Progress</span>
          <span style={{ fontSize: 13, color: c.textSecondary }}>{stats?.completed ?? 0} / {challenges.length}</span>
        </div>
        <div style={{ background: c.border, borderRadius: 100, height: 8, overflow: 'hidden' }}>
          <div style={{
            background: `linear-gradient(90deg, ${c.blue}, ${c.green})`,
            height: '100%', borderRadius: 100,
            width: `${completionPct}%`,
            transition: 'width 0.5s ease',
          }} />
        </div>
      </div>

      {/* By difficulty */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: c.textSecondary }}>Progress by Difficulty</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {byDifficulty.map(({ difficulty, total, done }) => (
            <div key={difficulty} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{
                width: 64, fontSize: 12, color: DIFFICULTY_COLOR[difficulty], flexShrink: 0,
              }}>{difficulty}</span>
              <div style={{ flex: 1, background: c.bgSurface, borderRadius: 100, height: 6, overflow: 'hidden' }}>
                <div style={{
                  background: DIFFICULTY_COLOR[difficulty],
                  height: '100%', borderRadius: 100,
                  width: total > 0 ? `${Math.round((done / total) * 100)}%` : '0%',
                  opacity: 0.8,
                }} />
              </div>
              <span style={{ fontSize: 12, color: c.textMuted, width: 40, textAlign: 'right', flexShrink: 0 }}>
                {done}/{total}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Resume / Next */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
        {resumeChallenge && (
          <button
            onClick={() => openChallenge(resumeChallenge.id)}
            style={{
              padding: '14px 16px', background: c.bgSurface, border: `1px solid ${c.yellow}33`,
              borderRadius: 10, cursor: 'pointer', textAlign: 'left',
            }}
          >
            <div style={{ color: c.yellow, fontSize: 11, marginBottom: 6 }}>▶ RESUME</div>
            <div style={{ color: c.textPrimary, fontSize: 14, fontWeight: 500 }}>{resumeChallenge.title}</div>
            <div style={{ color: c.textMuted, fontSize: 11, marginTop: 4 }}>
              {resumeChallenge.progress.attempts} attempts · {formatTime(resumeChallenge.progress.time_spent)}
            </div>
          </button>
        )}
        {nextChallenge && (
          <button
            onClick={() => openChallenge(nextChallenge.id)}
            style={{
              padding: '14px 16px', background: c.bgSurface, border: `1px solid ${c.green}33`,
              borderRadius: 10, cursor: 'pointer', textAlign: 'left',
            }}
          >
            <div style={{ color: c.green, fontSize: 11, marginBottom: 6 }}>→ NEXT UP</div>
            <div style={{ color: c.textPrimary, fontSize: 14, fontWeight: 500 }}>{nextChallenge.title}</div>
            <div style={{ color: DIFFICULTY_COLOR[nextChallenge.difficulty], fontSize: 11, marginTop: 4 }}>
              {nextChallenge.difficulty}
            </div>
          </button>
        )}
      </div>

      {/* Recent activity */}
      {stats?.recentActivity && stats.recentActivity.length > 0 && (
        <div>
          <h2 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: c.textSecondary }}>Recent Activity</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {stats.recentActivity.slice(0, 6).map((a) => {
              const ch = challenges.find((x) => x.id === a.challenge_id)
              return (
                <button
                  key={a.challenge_id + a.updated_at}
                  onClick={() => openChallenge(a.challenge_id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '8px 12px', background: c.bgSurface, borderRadius: 8,
                    border: `1px solid ${c.border}`, cursor: 'pointer', textAlign: 'left',
                  }}
                >
                  <span style={{ fontSize: 12 }}>
                    {a.status === 'completed' ? '✅' : '🔄'}
                  </span>
                  <span style={{ flex: 1, color: c.textPrimary, fontSize: 13 }}>
                    {ch?.title ?? a.challenge_id}
                  </span>
                  <span style={{ color: c.textMuted, fontSize: 11 }}>
                    {formatTime(a.time_spent)}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
