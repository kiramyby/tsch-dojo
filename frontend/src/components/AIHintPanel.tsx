import { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import { api } from '../api/client'
import { useStore } from '../store/useStore'
import { themes } from '../theme'
import type { ChallengeDetail } from '../types'

interface Props {
  challenge: ChallengeDetail
  currentCode: string
  mode: 'hint' | 'explain'
  communityCode?: string
}

export function AIHintPanel({ challenge, currentCode, mode, communityCode }: Props) {
  const { appTheme } = useStore()
  const c = themes[appTheme]
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [question, setQuestion] = useState('')
  const [done, setDone] = useState(false)
  const cancelRef = useRef<(() => void) | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setContent('')
    setDone(false)
    cancelRef.current?.()
  }, [challenge.id, mode])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [content])

  function startStream(customQuestion?: string) {
    if (loading) {
      cancelRef.current?.()
      setLoading(false)
      return
    }

    setContent('')
    setDone(false)
    setLoading(true)

    const base = {
      challengeId: challenge.id,
      title: challenge.title,
      difficulty: challenge.difficulty,
      tags: challenge.tags,
      template: challenge.template,
      testCases: challenge.testCases,
    }

    if (mode === 'hint') {
      cancelRef.current = api.ai.streamHint(
        { ...base, currentCode, question: customQuestion },
        (chunk) => setContent((prev) => prev + chunk),
        () => { setLoading(false); setDone(true) },
        (err) => { setContent((prev) => prev + `\n\n*Error: ${err}*`); setLoading(false) }
      )
    } else {
      cancelRef.current = api.ai.streamExplain(
        { ...base, userCode: currentCode, communityCode },
        (chunk) => setContent((prev) => prev + chunk),
        () => { setLoading(false); setDone(true) },
        (err) => { setContent((prev) => prev + `\n\n*Error: ${err}*`); setLoading(false) }
      )
    }
  }

  function handleAsk(e: React.FormEvent) {
    e.preventDefault()
    if (!question.trim()) return
    startStream(question)
    setQuestion('')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: c.bgPage }}>
      {/* Header */}
      <div style={{
        padding: '12px 16px', borderBottom: `1px solid ${c.bgSurface}`,
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <span style={{ fontSize: 16 }}>{mode === 'hint' ? '💡' : '📖'}</span>
        <span style={{ color: c.textPrimary, fontSize: 14, fontWeight: 600 }}>
          {mode === 'hint' ? 'Ask for a Hint' : 'Explain Solution'}
        </span>
      </div>

      {/* Content area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        {!content && !loading && (
          <div style={{ color: c.textMuted, fontSize: 13, lineHeight: 1.6 }}>
            {mode === 'hint'
              ? "Stuck? Ask for a Socratic hint — I'll guide your thinking without spoiling the answer."
              : "Ready to see how it works? Get an explanation of your solution and alternatives."}
          </div>
        )}

        {content && (
          <div style={{ color: c.textPrimary, fontSize: 13, lineHeight: 1.7 }}>
            <ReactMarkdown
              components={{
                code: ({ children, className }) => {
                  const isBlock = className?.includes('language-')
                  return isBlock ? (
                    <pre style={{
                      background: c.bgSurface, padding: '10px 14px', borderRadius: 6,
                      overflowX: 'auto', margin: '8px 0', fontSize: 12,
                    }}>
                      <code style={{ color: c.textPrimary, fontFamily: 'monospace' }}>{children}</code>
                    </pre>
                  ) : (
                    <code style={{
                      background: c.bgSurface, padding: '1px 5px', borderRadius: 3,
                      color: c.cyan, fontSize: '0.9em', fontFamily: 'monospace',
                    }}>{children}</code>
                  )
                },
                p: ({ children }) => <p style={{ marginBottom: 10 }}>{children}</p>,
                h3: ({ children }) => (
                  <h3 style={{ color: c.blue, marginBottom: 8, marginTop: 16, fontSize: 14 }}>{children}</h3>
                ),
                ul: ({ children }) => <ul style={{ paddingLeft: 18, marginBottom: 10 }}>{children}</ul>,
                li: ({ children }) => <li style={{ marginBottom: 4 }}>{children}</li>,
                strong: ({ children }) => <strong style={{ color: c.red }}>{children}</strong>,
              }}
            >
              {content}
            </ReactMarkdown>
            {loading && (
              <span style={{ color: c.textMuted, animation: 'pulse 1s infinite' }}>▋</span>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Ask question form (hint mode only) */}
      {mode === 'hint' && (
        <form onSubmit={handleAsk} style={{
          padding: '10px 12px', borderTop: `1px solid ${c.bgSurface}`,
          display: 'flex', gap: 8,
        }}>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a specific question..."
            style={{
              flex: 1, padding: '7px 10px', background: c.bgSurface,
              border: `1px solid ${c.border}`, borderRadius: 6,
              color: c.textPrimary, fontSize: 13, outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={!question.trim() && !loading}
            style={{
              padding: '7px 12px', background: c.blue + '22', border: `1px solid ${c.blue}44`,
              borderRadius: 6, color: c.blue, fontSize: 12, cursor: 'pointer',
            }}
          >
            Ask
          </button>
        </form>
      )}

      {/* Action button */}
      <div style={{ padding: '10px 12px', borderTop: mode === 'hint' ? 'none' : `1px solid ${c.bgSurface}` }}>
        <button
          onClick={() => startStream()}
          style={{
            width: '100%', padding: '8px', borderRadius: 6, cursor: 'pointer',
            background: loading ? c.red + '22' : mode === 'hint' ? c.blue + '22' : c.green + '22',
            border: `1px solid ${loading ? c.red + '44' : mode === 'hint' ? c.blue + '44' : c.green + '44'}`,
            color: loading ? c.red : mode === 'hint' ? c.blue : c.green,
            fontSize: 13, fontWeight: 500,
          }}
        >
          {loading ? '⏹ Stop' : mode === 'hint' ? '💡 Get Hint' : '📖 Explain My Solution'}
        </button>
      </div>
    </div>
  )
}
