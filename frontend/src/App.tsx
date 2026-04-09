import { useEffect, useState } from 'react'
import { useStore } from './store/useStore'
import { themes } from './theme'
import { api } from './api/client'
import { ChallengeList } from './components/ChallengeList'
import { ChallengeEditor } from './components/ChallengeEditor'
import { Dashboard } from './components/Dashboard'

function NavButton({
  active, onClick, children, c,
}: { active: boolean; onClick: () => void; children: React.ReactNode; c: typeof themes.dark }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '6px 12px', borderRadius: 6, border: 'none', cursor: 'pointer',
        background: active ? c.bgSurface : 'transparent',
        color: active ? c.textPrimary : c.textMuted,
        fontSize: 13, fontWeight: active ? 600 : 400,
        outline: active ? `1px solid ${c.border}` : 'none',
      }}
    >
      {children}
    </button>
  )
}

export function App() {
  const { view, setView, challenges, setChallenges, currentChallenge, appTheme, toggleTheme } = useStore()
  const c = themes[appTheme]
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Apply theme to document root for scrollbar + selection colors
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', appTheme)
    document.body.style.background = c.bgPage
    document.body.style.color = c.textPrimary
  }, [appTheme, c.bgPage, c.textPrimary])

  useEffect(() => {
    api.challenges
      .list()
      .then((data) => { setChallenges(data); setLoading(false) })
      .catch((err) => { setError(String(err)); setLoading(false) })
  }, [setChallenges])

  const completed = challenges.filter((c) => c.progress.status === 'completed').length

  if (loading) {
    return (
      <div style={{
        height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: c.bgPage, color: c.textMuted, fontSize: 14,
      }}>
        Loading challenges...
      </div>
    )
  }

  if (error) {
    return (
      <div style={{
        height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', background: c.bgPage, color: c.red, gap: 8,
      }}>
        <div style={{ fontSize: 14 }}>Failed to connect to backend</div>
        <div style={{ fontSize: 12, color: c.textMuted }}>{error}</div>
        <div style={{ fontSize: 12, color: c.textMuted }}>Make sure the backend is running on port 3001</div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: c.bgPage }}>
      {view !== 'challenge' && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 4,
          padding: '8px 16px', borderBottom: `1px solid ${c.border}`,
          background: c.bgDeep, flexShrink: 0,
        }}>
          <span style={{ color: c.textPrimary, fontSize: 14, fontWeight: 700, marginRight: 8 }}>
            TS<span style={{ color: c.blue }}>∂</span>
          </span>
          <NavButton active={view === 'dashboard'} onClick={() => setView('dashboard')} c={c}>Dashboard</NavButton>
          <NavButton active={view === 'list'} onClick={() => setView('list')} c={c}>Challenges</NavButton>
          <div style={{ flex: 1 }} />
          <span style={{ color: c.textMuted, fontSize: 12 }}>
            {completed}/{challenges.length} completed
          </span>
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            title={`Switch to ${appTheme === 'dark' ? 'light' : 'dark'} mode`}
            style={{
              marginLeft: 8, width: 30, height: 30, borderRadius: 6,
              background: 'transparent', border: `1px solid ${c.border}`,
              color: c.textMuted, cursor: 'pointer', fontSize: 15,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            {appTheme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      )}

      <div style={{ flex: 1, overflow: 'hidden' }}>
        {view === 'dashboard' && <Dashboard />}
        {view === 'list' && (
          <div style={{ height: '100%', maxWidth: 700, margin: '0 auto', borderLeft: `1px solid ${c.border}`, borderRight: `1px solid ${c.border}` }}>
            <ChallengeList />
          </div>
        )}
        {view === 'challenge' && currentChallenge && <ChallengeEditor />}
        {view === 'challenge' && !currentChallenge && (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.textMuted, fontSize: 14 }}>
            No challenge selected
          </div>
        )}
      </div>
    </div>
  )
}
