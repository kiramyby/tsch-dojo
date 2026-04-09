import { useState, useEffect } from 'react'
import * as Diff from 'diff'
import { api } from '../api/client'
import { useStore } from '../store/useStore'
import { themes } from '../theme'
import type { CommunitySolution } from '../types'

interface Props {
  challengeId: string
  userCode: string
}

export function DiffViewer({ challengeId, userCode }: Props) {
  const { appTheme } = useStore()
  const c = themes[appTheme]
  const [solutions, setSolutions] = useState<CommunitySolution[]>([])
  const [selected, setSelected] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showDiff, setShowDiff] = useState(false)
  const [flushing, setFlushing] = useState(false)

  function load(id: string) {
    setLoading(true)
    api.solutions
      .get(id)
      .then((s) => { setSolutions(s); setSelected(0) })
      .catch(() => setSolutions([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(challengeId) }, [challengeId])

  async function handleFlush() {
    setFlushing(true)
    try {
      const s = await api.solutions.flush(challengeId)
      setSolutions(s)
      setSelected(0)
    } catch {
      // ignore
    } finally {
      setFlushing(false)
    }
  }

  const currentSolution = solutions[selected]

  const diff = currentSolution
    ? Diff.diffLines(userCode.trim(), currentSolution.code.trim())
    : null

  const unchanged = diff ? diff.filter((p) => !p.added && !p.removed).reduce((n, p) => n + (p.count ?? 0), 0) : 0
  const added = diff ? diff.filter((p) => p.added).reduce((n, p) => n + (p.count ?? 0), 0) : 0
  const removed = diff ? diff.filter((p) => p.removed).reduce((n, p) => n + (p.count ?? 0), 0) : 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: c.bgPage }}>
      {/* Header */}
      <div style={{ padding: '12px 16px', borderBottom: `1px solid ${c.bgSurface}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span style={{ fontSize: 16 }}>🔍</span>
          <span style={{ color: c.textPrimary, fontSize: 14, fontWeight: 600 }}>Community Solutions</span>
          {solutions.length > 0 && (
            <span style={{ color: c.textMuted, fontSize: 11 }}>({solutions.length} found)</span>
          )}
          <button
            onClick={handleFlush}
            disabled={flushing}
            title="Re-fetch from GitHub"
            style={{
              marginLeft: 'auto', padding: '2px 7px', borderRadius: 4, fontSize: 11, cursor: 'pointer',
              background: 'transparent', border: `1px solid ${c.border}`,
              color: flushing ? c.textMuted : c.textMuted,
            }}
          >
            {flushing ? '↻ Fetching...' : '↻ Refresh'}
          </button>
        </div>

        {solutions.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={() => setShowDiff(!showDiff)}
              style={{
                padding: '3px 8px', borderRadius: 4, fontSize: 11, cursor: 'pointer',
                background: showDiff ? c.blue + '22' : 'transparent',
                border: `1px solid ${showDiff ? c.blue + '44' : c.border}`,
                color: showDiff ? c.blue : c.textMuted,
              }}
            >
              {showDiff ? 'Show Code' : 'Show Diff'}
            </button>
            {showDiff && diff && (
              <span style={{ fontSize: 11, color: c.textMuted }}>
                <span style={{ color: c.green }}>+{added}</span>
                {' '}
                <span style={{ color: c.red }}>-{removed}</span>
                {' '}
                <span>{unchanged} same</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Solution selector */}
      {solutions.length > 1 && (
        <div style={{ padding: '8px 12px', borderBottom: `1px solid ${c.bgSurface}`, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {solutions.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setSelected(i)}
              style={{
                padding: '2px 8px', borderRadius: 4, fontSize: 11, cursor: 'pointer',
                background: selected === i ? c.border : 'transparent',
                border: '1px solid',
                borderColor: selected === i ? c.blue + '44' : c.border,
                color: selected === i ? c.textPrimary : c.textMuted,
              }}
            >
              {s.author ?? `Solution ${i + 1}`}
              {s.votes > 0 && (
                <span style={{ marginLeft: 4, color: c.yellow, fontSize: 10 }}>
                  +{s.votes}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
        {loading && (
          <div style={{ color: c.textMuted, fontSize: 13, padding: 8 }}>Loading solutions...</div>
        )}

        {!loading && solutions.length === 0 && (
          <div style={{ color: c.textMuted, fontSize: 13, padding: 8, lineHeight: 1.6 }}>
            No community solutions found yet.
            <br />
            <span style={{ fontSize: 12 }}>Run <code style={{ background: c.bgSurface, padding: '1px 4px', borderRadius: 3 }}>bun src/scripts/fetch-solutions.ts</code> to bulk import from GitHub.</span>
          </div>
        )}

        {!loading && currentSolution && !showDiff && (
          <pre style={{
            background: c.bgSurface, borderRadius: 6, padding: '10px 14px',
            overflowX: 'auto', fontSize: 12, lineHeight: 1.6,
            color: c.textPrimary, fontFamily: 'monospace',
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
                  background: part.added ? c.green + '11' : part.removed ? c.red + '11' : 'transparent',
                  borderLeft: `3px solid ${part.added ? c.green : part.removed ? c.red : 'transparent'}`,
                  padding: '0 8px',
                  color: part.added ? c.green : part.removed ? c.red : c.textFaint,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {(part.added ? '+ ' : part.removed ? '- ' : '  ') + part.value}
              </div>
            ))}
          </div>
        )}

        {currentSolution && (
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {/* Reactions */}
            {currentSolution.votes > 0 && (
              <span style={{ fontSize: 11, color: c.yellow }}>
                👍 {currentSolution.votes} reactions
              </span>
            )}

            {/* References */}
            {currentSolution.refs && JSON.parse(currentSolution.refs).length > 0 && (
              <div>
                <div style={{ fontSize: 11, color: c.textMuted, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>
                  References
                </div>
                {(JSON.parse(currentSolution.refs) as string[]).map((ref) => (
                  <a
                    key={ref}
                    href={ref}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: c.blue, fontSize: 11, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                  >
                    📎 {ref}
                  </a>
                ))}
              </div>
            )}

            {/* Issue link */}
            {currentSolution.url && (
              <a
                href={currentSolution.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: c.textMuted, fontSize: 11 }}
              >
                View issue on GitHub →
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
