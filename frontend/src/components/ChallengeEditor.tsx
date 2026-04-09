import { useEffect, useRef, useCallback } from 'react'
import { MonacoEditor } from './MonacoEditor'
import { AIHintPanel } from './AIHintPanel'
import { DiffViewer } from './DiffViewer'
import { KnowledgePanel } from './KnowledgePanel'
import { useStore } from '../store/useStore'
import { api } from '../api/client'
import type { Difficulty } from '../types'

const DIFFICULTY_COLOR: Record<Difficulty, string> = {
  warm: '#4ade80',
  easy: '#60a5fa',
  medium: '#f97316',
  hard: '#f43f5e',
  extreme: '#a855f7',
}

function formatTime(s: number): string {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export function ChallengeEditor() {
  const {
    currentChallenge,
    codeMap,
    setCode,
    typeCheckResult,
    setTypeCheckResult,
    isChecking,
    setChecking,
    timerSeconds,
    timerRunning,
    startTimer,
    stopTimer,
    tickTimer,
    rightPanel,
    setRightPanel,
    setView,
    updateChallengeProgress,
  } = useStore()

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const autoSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const challenge = currentChallenge!
  const code = codeMap[challenge.id] ?? challenge.template

  // Timer tick
  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(tickTimer, 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [timerRunning, tickTimer])

  // Start timer when opening a challenge; stop and save on unmount
  useEffect(() => {
    startTimer()
    return () => { stopTimer() }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challenge.id])

  // Auto-save progress periodically
  const saveProgress = useCallback(async (currentCode: string, status?: string) => {
    await api.progress.update(challenge.id, {
      status: status ?? 'in_progress',
      timeSpent: timerSeconds,
      code: currentCode,
    })
    updateChallengeProgress(challenge.id, {
      status: (status ?? 'in_progress') as 'in_progress' | 'completed' | 'not_started',
      time_spent: challenge.progress.time_spent + timerSeconds,
    })
  }, [challenge.id, timerSeconds, challenge.progress.time_spent, updateChallengeProgress])

  function handleCodeChange(newCode: string) {
    setCode(challenge.id, newCode)
    setTypeCheckResult(null)

    // Debounced auto-save
    if (autoSaveRef.current) clearTimeout(autoSaveRef.current)
    autoSaveRef.current = setTimeout(() => {
      saveProgress(newCode)
    }, 3000)
  }

  async function runTypeCheck() {
    setChecking(true)
    stopTimer()

    try {
      const result = await api.typecheck.run(code, challenge.testCases)
      setTypeCheckResult(result)

      if (result.passed) {
        stopTimer()
        await api.progress.update(challenge.id, {
          status: 'completed',
          timeSpent: timerSeconds,
          code,
          passed: true,
        })
        updateChallengeProgress(challenge.id, {
          status: 'completed',
          completed_at: new Date().toISOString(),
          attempts: challenge.progress.attempts + 1,
        })
        // Auto-show explanation after solving
        setRightPanel('explain')
      } else {
        await api.progress.update(challenge.id, {
          status: 'in_progress',
          timeSpent: timerSeconds,
          code,
          passed: false,
          errors: JSON.stringify(result.errors.slice(0, 3)),
        })
        updateChallengeProgress(challenge.id, {
          attempts: challenge.progress.attempts + 1,
        })
        startTimer()
      }
    } catch (err) {
      setTypeCheckResult({ passed: false, errors: [{ file: '', line: 0, col: 0, message: String(err), code: 0 }] })
      startTimer()
    } finally {
      setChecking(false)
    }
  }

  const solved = challenge.progress.status === 'completed'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#0f0f13' }}>
      {/* Top bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px',
        height: 44, borderBottom: '1px solid #1e1e2e', flexShrink: 0,
      }}>
        <button
          onClick={() => { stopTimer(); setView('list') }}
          style={{ background: 'none', border: 'none', color: '#6c7086', cursor: 'pointer', fontSize: 16, padding: '0 4px' }}
        >
          ←
        </button>

        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
          <span style={{
            padding: '2px 7px', borderRadius: 4, fontSize: 11,
            color: DIFFICULTY_COLOR[challenge.difficulty],
            background: DIFFICULTY_COLOR[challenge.difficulty] + '18',
            flexShrink: 0,
          }}>
            {challenge.difficulty}
          </span>
          <span style={{ color: '#cdd6f4', fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {challenge.title}
          </span>
          {challenge.tags.map((tag) => (
            <span key={tag} style={{
              padding: '1px 6px', borderRadius: 10, fontSize: 10,
              background: '#89b4fa14', color: '#89b4fa88', flexShrink: 0,
            }}>{tag}</span>
          ))}
        </div>

        {/* Timer */}
        <div style={{
          fontFamily: 'monospace', fontSize: 13,
          color: timerRunning ? '#a6e3a1' : '#6c7086',
          minWidth: 50, textAlign: 'right',
        }}>
          {formatTime(timerSeconds)}
        </div>

        {/* Attempts badge */}
        {challenge.progress.attempts > 0 && (
          <span style={{ color: '#6c7086', fontSize: 11 }}>
            ×{challenge.progress.attempts}
          </span>
        )}

        {solved && <span style={{ fontSize: 14 }}>✅</span>}

        {/* Run button */}
        <button
          onClick={runTypeCheck}
          disabled={isChecking}
          style={{
            padding: '5px 14px', borderRadius: 6, fontSize: 13, cursor: 'pointer',
            background: isChecking ? '#313244' : '#a6e3a122',
            border: `1px solid ${isChecking ? '#45475a' : '#a6e3a144'}`,
            color: isChecking ? '#6c7086' : '#a6e3a1',
            fontWeight: 500,
          }}
        >
          {isChecking ? 'Checking...' : '▶ Run Tests'}
        </button>
      </div>

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Main editor area */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Editor */}
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <MonacoEditor
              code={code}
              onChange={handleCodeChange}
              testCases={challenge.testCases}
            />
          </div>

          {/* Test cases panel (collapsible) */}
          <div style={{ flexShrink: 0, borderTop: '1px solid #1e1e2e' }}>
            <details style={{ background: '#0d0d10' }}>
              <summary style={{
                padding: '6px 16px', cursor: 'pointer', color: '#6c7086', fontSize: 12,
                userSelect: 'none', listStyle: 'none', display: 'flex', alignItems: 'center', gap: 6,
              }}>
                <span>▸ Test Cases</span>
                {typeCheckResult && (
                  <span style={{
                    padding: '1px 8px', borderRadius: 10, fontSize: 11,
                    background: typeCheckResult.passed ? '#a6e3a122' : '#f38ba822',
                    color: typeCheckResult.passed ? '#a6e3a1' : '#f38ba8',
                  }}>
                    {typeCheckResult.passed ? '✓ All passed' : `✗ ${typeCheckResult.errors.length} error(s)`}
                  </span>
                )}
              </summary>
              <div style={{ padding: '0 16px 12px', maxHeight: 180, overflowY: 'auto' }}>
                <pre style={{
                  color: '#585b70', fontSize: 12, lineHeight: 1.6,
                  fontFamily: 'monospace', whiteSpace: 'pre-wrap',
                }}>
                  {challenge.testCases}
                </pre>
                {typeCheckResult && !typeCheckResult.passed && (
                  <div style={{ marginTop: 8 }}>
                    {typeCheckResult.errors.map((e, i) => (
                      <div key={i} style={{
                        padding: '4px 10px', marginBottom: 4, borderRadius: 4,
                        background: '#f38ba811', borderLeft: '3px solid #f38ba8',
                        color: '#f38ba8', fontSize: 11, fontFamily: 'monospace',
                      }}>
                        [{e.file}:{e.line}:{e.col}] TS{e.code}: {e.message}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </details>
          </div>
        </div>

        {/* Right panel */}
        <div style={{ display: 'flex', flexShrink: 0 }}>
          {/* Panel toggle buttons */}
          <div style={{
            display: 'flex', flexDirection: 'column', gap: 4, padding: '8px 6px',
            borderLeft: '1px solid #1e1e2e', background: '#0d0d10',
          }}>
            {([
              { key: 'knowledge', icon: '📚', label: 'Docs' },
              { key: 'hint', icon: '💡', label: 'Hint' },
              { key: 'diff', icon: '🔍', label: 'Diff' },
              ...(solved ? [{ key: 'explain', icon: '📖', label: 'Explain' }] : []),
            ] as const).map(({ key, icon, label }) => (
              <button
                key={key}
                onClick={() => setRightPanel(key as Parameters<typeof setRightPanel>[0])}
                title={label}
                style={{
                  width: 36, height: 36, borderRadius: 6, border: 'none',
                  background: rightPanel === key ? '#1e1e2e' : 'transparent',
                  cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  outline: rightPanel === key ? '1px solid #313244' : 'none',
                }}
              >
                {icon}
              </button>
            ))}
          </div>

          {/* Panel content */}
          {rightPanel && (
            <div style={{ width: 320, borderLeft: '1px solid #1e1e2e', overflow: 'hidden' }}>
              {rightPanel === 'knowledge' && <KnowledgePanel tags={challenge.tags} />}
              {rightPanel === 'hint' && (
                <AIHintPanel challenge={challenge} currentCode={code} mode="hint" />
              )}
              {rightPanel === 'diff' && (
                <DiffViewer challengeId={challenge.id} userCode={code} />
              )}
              {rightPanel === 'explain' && (
                <AIHintPanel challenge={challenge} currentCode={code} mode="explain" />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
