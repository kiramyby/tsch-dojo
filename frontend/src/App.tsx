import { useEffect, useState } from 'react'
import { useStore } from './store/useStore'
import { api } from './api/client'
import { ChallengeList } from './components/ChallengeList'
import { ChallengeEditor } from './components/ChallengeEditor'
import { Dashboard } from './components/Dashboard'

function NavButton({
  active, onClick, children,
}: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '6px 12px', borderRadius: 6, border: 'none', cursor: 'pointer',
        background: active ? '#1e1e2e' : 'transparent',
        color: active ? '#cdd6f4' : '#6c7086',
        fontSize: 13, fontWeight: active ? 600 : 400,
        outline: active ? '1px solid #313244' : 'none',
      }}
    >
      {children}
    </button>
  )
}

export function App() {
  const { view, setView, challenges, setChallenges, currentChallenge } = useStore()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.challenges
      .list()
      .then((data) => {
        setChallenges(data)
        setLoading(false)
      })
      .catch((err) => {
        setError(String(err))
        setLoading(false)
      })
  }, [setChallenges])

  const completed = challenges.filter((c) => c.progress.status === 'completed').length

  if (loading) {
    return (
      <div style={{
        height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#0f0f13', color: '#6c7086', fontSize: 14,
      }}>
        Loading challenges...
      </div>
    )
  }

  if (error) {
    return (
      <div style={{
        height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', background: '#0f0f13', color: '#f38ba8', gap: 8,
      }}>
        <div style={{ fontSize: 14 }}>Failed to connect to backend</div>
        <div style={{ fontSize: 12, color: '#6c7086' }}>{error}</div>
        <div style={{ fontSize: 12, color: '#6c7086' }}>Make sure the backend is running on port 3001</div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#0f0f13' }}>
      {/* Navigation bar */}
      {view !== 'challenge' && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 4,
          padding: '8px 16px', borderBottom: '1px solid #1e1e2e',
          background: '#0d0d10', flexShrink: 0,
        }}>
          <span style={{ color: '#cdd6f4', fontSize: 14, fontWeight: 700, marginRight: 8 }}>
            TS<span style={{ color: '#89b4fa' }}>∂</span>
          </span>
          <NavButton active={view === 'dashboard'} onClick={() => setView('dashboard')}>
            Dashboard
          </NavButton>
          <NavButton active={view === 'list'} onClick={() => setView('list')}>
            Challenges
          </NavButton>
          <div style={{ flex: 1 }} />
          <span style={{ color: '#6c7086', fontSize: 12 }}>
            {completed}/{challenges.length} completed
          </span>
        </div>
      )}

      {/* Main content */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {view === 'dashboard' && <Dashboard />}
        {view === 'list' && (
          <div style={{ height: '100%', maxWidth: 700, margin: '0 auto', borderLeft: '1px solid #1e1e2e', borderRight: '1px solid #1e1e2e' }}>
            <ChallengeList />
          </div>
        )}
        {view === 'challenge' && currentChallenge && <ChallengeEditor />}
        {view === 'challenge' && !currentChallenge && (
          <div style={{
            height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#6c7086', fontSize: 14,
          }}>
            No challenge selected
          </div>
        )}
      </div>
    </div>
  )
}
