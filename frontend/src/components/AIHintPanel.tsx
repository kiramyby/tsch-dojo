import { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import { api } from '../api/client'
import type { ChallengeDetail } from '../types'

interface Props {
  challenge: ChallengeDetail
  currentCode: string
  mode: 'hint' | 'explain'
  communityCode?: string
}

export function AIHintPanel({ challenge, currentCode, mode, communityCode }: Props) {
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
        (chunk) => setContent((c) => c + chunk),
        () => { setLoading(false); setDone(true) },
        (err) => { setContent((c) => c + `\n\n*Error: ${err}*`); setLoading(false) }
      )
    } else {
      cancelRef.current = api.ai.streamExplain(
        { ...base, userCode: currentCode, communityCode },
        (chunk) => setContent((c) => c + chunk),
        () => { setLoading(false); setDone(true) },
        (err) => { setContent((c) => c + `\n\n*Error: ${err}*`); setLoading(false) }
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
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#0f0f13' }}>
      {/* Header */}
      <div style={{
        padding: '12px 16px', borderBottom: '1px solid #1e1e2e',
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <span style={{ fontSize: 16 }}>{mode === 'hint' ? '💡' : '📖'}</span>
        <span style={{ color: '#cdd6f4', fontSize: 14, fontWeight: 600 }}>
          {mode === 'hint' ? 'Ask for a Hint' : 'Explain Solution'}
        </span>
      </div>

      {/* Content area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        {!content && !loading && (
          <div style={{ color: '#6c7086', fontSize: 13, lineHeight: 1.6 }}>
            {mode === 'hint'
              ? "Stuck? Ask for a Socratic hint — I'll guide your thinking without spoiling the answer."
              : "Ready to see how it works? Get an explanation of your solution and alternatives."}
          </div>
        )}

        {content && (
          <div style={{ color: '#cdd6f4', fontSize: 13, lineHeight: 1.7 }}>
            <ReactMarkdown
              components={{
                code: ({ children, className }) => {
                  const isBlock = className?.includes('language-')
                  return isBlock ? (
                    <pre style={{
                      background: '#1e1e2e', padding: '10px 14px', borderRadius: 6,
                      overflowX: 'auto', margin: '8px 0', fontSize: 12,
                    }}>
                      <code style={{ color: '#cdd6f4', fontFamily: 'monospace' }}>{children}</code>
                    </pre>
                  ) : (
                    <code style={{
                      background: '#1e1e2e', padding: '1px 5px', borderRadius: 3,
                      color: '#89dceb', fontSize: '0.9em', fontFamily: 'monospace',
                    }}>{children}</code>
                  )
                },
                p: ({ children }) => <p style={{ marginBottom: 10 }}>{children}</p>,
                h3: ({ children }) => (
                  <h3 style={{ color: '#89b4fa', marginBottom: 8, marginTop: 16, fontSize: 14 }}>{children}</h3>
                ),
                ul: ({ children }) => <ul style={{ paddingLeft: 18, marginBottom: 10 }}>{children}</ul>,
                li: ({ children }) => <li style={{ marginBottom: 4 }}>{children}</li>,
                strong: ({ children }) => <strong style={{ color: '#f38ba8' }}>{children}</strong>,
              }}
            >
              {content}
            </ReactMarkdown>
            {loading && (
              <span style={{ color: '#6c7086', animation: 'pulse 1s infinite' }}>▋</span>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Ask question form (hint mode only) */}
      {mode === 'hint' && (
        <form onSubmit={handleAsk} style={{
          padding: '10px 12px', borderTop: '1px solid #1e1e2e',
          display: 'flex', gap: 8,
        }}>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a specific question..."
            style={{
              flex: 1, padding: '7px 10px', background: '#1e1e2e',
              border: '1px solid #313244', borderRadius: 6,
              color: '#cdd6f4', fontSize: 13, outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={!question.trim() && !loading}
            style={{
              padding: '7px 12px', background: '#89b4fa22', border: '1px solid #89b4fa44',
              borderRadius: 6, color: '#89b4fa', fontSize: 12, cursor: 'pointer',
            }}
          >
            Ask
          </button>
        </form>
      )}

      {/* Action button */}
      <div style={{ padding: '10px 12px', borderTop: mode === 'hint' ? 'none' : '1px solid #1e1e2e' }}>
        <button
          onClick={() => startStream()}
          style={{
            width: '100%', padding: '8px', borderRadius: 6, cursor: 'pointer',
            background: loading ? '#f38ba822' : mode === 'hint' ? '#89b4fa22' : '#a6e3a122',
            border: `1px solid ${loading ? '#f38ba844' : mode === 'hint' ? '#89b4fa44' : '#a6e3a144'}`,
            color: loading ? '#f38ba8' : mode === 'hint' ? '#89b4fa' : '#a6e3a1',
            fontSize: 13, fontWeight: 500,
          }}
        >
          {loading ? '⏹ Stop' : mode === 'hint' ? '💡 Get Hint' : '📖 Explain My Solution'}
        </button>
      </div>
    </div>
  )
}
