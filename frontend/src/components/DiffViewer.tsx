import { useState, useEffect } from 'react'
import * as Diff from 'diff'
import { api } from '../api/client'
import type { CommunitySolution } from '../types'

interface Props {
  challengeId: string
  userCode: string
}

export function DiffViewer({ challengeId, userCode }: Props) {
  const [solutions, setSolutions] = useState<CommunitySolution[]>([])
  const [selected, setSelected] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showDiff, setShowDiff] = useState(false)

  useEffect(() => {
    setLoading(true)
    api.solutions
      .get(challengeId)
      .then((s) => { setSolutions(s); setSelected(0) })
      .catch(() => setSolutions([]))
      .finally(() => setLoading(false))
  }, [challengeId])

  const currentSolution = solutions[selected]

  const diff = currentSolution
    ? Diff.diffLines(userCode.trim(), currentSolution.code.trim())
    : null

  const unchanged = diff ? diff.filter((p) => !p.added && !p.removed).reduce((n, p) => n + (p.count ?? 0), 0) : 0
  const added = diff ? diff.filter((p) => p.added).reduce((n, p) => n + (p.count ?? 0), 0) : 0
  const removed = diff ? diff.filter((p) => p.removed).reduce((n, p) => n + (p.count ?? 0), 0) : 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#0f0f13' }}>
      {/* Header */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid #1e1e2e' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span style={{ fontSize: 16 }}>🔍</span>
          <span style={{ color: '#cdd6f4', fontSize: 14, fontWeight: 600 }}>Community Solutions</span>
          {solutions.length > 0 && (
            <span style={{ color: '#6c7086', fontSize: 11 }}>({solutions.length} found)</span>
          )}
        </div>

        {solutions.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={() => setShowDiff(!showDiff)}
              style={{
                padding: '3px 8px', borderRadius: 4, fontSize: 11, cursor: 'pointer',
                background: showDiff ? '#89b4fa22' : 'transparent',
                border: `1px solid ${showDiff ? '#89b4fa44' : '#313244'}`,
                color: showDiff ? '#89b4fa' : '#6c7086',
              }}
            >
              {showDiff ? 'Show Code' : 'Show Diff'}
            </button>
            {showDiff && diff && (
              <span style={{ fontSize: 11, color: '#6c7086' }}>
                <span style={{ color: '#a6e3a1' }}>+{added}</span>
                {' '}
                <span style={{ color: '#f38ba8' }}>-{removed}</span>
                {' '}
                <span>{unchanged} same</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Solution selector */}
      {solutions.length > 1 && (
        <div style={{ padding: '8px 12px', borderBottom: '1px solid #1e1e2e', display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {solutions.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setSelected(i)}
              style={{
                padding: '2px 8px', borderRadius: 4, fontSize: 11, cursor: 'pointer',
                background: selected === i ? '#313244' : 'transparent',
                border: '1px solid',
                borderColor: selected === i ? '#89b4fa44' : '#313244',
                color: selected === i ? '#cdd6f4' : '#6c7086',
              }}
            >
              {s.author ? s.author.split('/').pop() : `Solution ${i + 1}`}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
        {loading && (
          <div style={{ color: '#6c7086', fontSize: 13, padding: 8 }}>Loading solutions...</div>
        )}

        {!loading && solutions.length === 0 && (
          <div style={{ color: '#6c7086', fontSize: 13, padding: 8, lineHeight: 1.6 }}>
            No community solutions found yet.
            <br />
            <span style={{ fontSize: 12 }}>Run <code style={{ background: '#1e1e2e', padding: '1px 4px', borderRadius: 3 }}>bun src/scripts/fetch-solutions.ts</code> to bulk import from GitHub.</span>
          </div>
        )}

        {!loading && currentSolution && !showDiff && (
          <pre style={{
            background: '#1e1e2e', borderRadius: 6, padding: '10px 14px',
            overflowX: 'auto', fontSize: 12, lineHeight: 1.6,
            color: '#cdd6f4', fontFamily: 'monospace',
          }}>
            <code>{currentSolution.code}</code>
          </pre>
        )}

        {!loading && currentSolution && showDiff && diff && (
          <div style={{ fontFamily: 'monospace', fontSize: 12, lineHeight: 1.6 }}>
            {diff.map((part, i) => (
              <div
                key={i}
                style={{
                  background: part.added ? '#a6e3a111' : part.removed ? '#f38ba811' : 'transparent',
                  borderLeft: `3px solid ${part.added ? '#a6e3a1' : part.removed ? '#f38ba8' : 'transparent'}`,
                  padding: '0 8px',
                  color: part.added ? '#a6e3a1' : part.removed ? '#f38ba8' : '#585b70',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {(part.added ? '+ ' : part.removed ? '- ' : '  ') + part.value}
              </div>
            ))}
          </div>
        )}

        {currentSolution?.url && (
          <div style={{ marginTop: 12 }}>
            <a
              href={currentSolution.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#89b4fa', fontSize: 12 }}
            >
              View on GitHub →
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
