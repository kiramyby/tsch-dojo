import { useState, useEffect } from 'react'
import { api } from '../api/client'
import { useStore } from '../store/useStore'
import { themes } from '../theme'
import type { KnowledgeTopic } from '../types'

interface Props {
  tags: string[]
}

export function KnowledgePanel({ tags }: Props) {
  const { appTheme } = useStore()
  const c = themes[appTheme]
  const [allTopics, setAllTopics] = useState<KnowledgeTopic[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    api.knowledge.all().then(setAllTopics).catch(() => {})
  }, [])

  const relevantTopics = allTopics.filter(
    (t) => tags.length === 0 || t.tags.some((tag) => tags.includes(tag))
  )
  const displayTopics = showAll || relevantTopics.length === 0 ? allTopics : relevantTopics

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: c.bgPage }}>
      {/* Header */}
      <div style={{ padding: '12px 16px', borderBottom: `1px solid ${c.bgSurface}` }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 16 }}>📚</span>
            <span style={{ color: c.textPrimary, fontSize: 14, fontWeight: 600 }}>Knowledge Base</span>
          </div>
          <button
            onClick={() => setShowAll(!showAll)}
            style={{
              padding: '2px 8px', borderRadius: 4, fontSize: 11, cursor: 'pointer',
              background: 'transparent', border: `1px solid ${c.border}`, color: c.textMuted,
            }}
          >
            {showAll ? 'Related only' : 'Show all'}
          </button>
        </div>
        {tags.length > 0 && (
          <div style={{ marginTop: 8, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {tags.map((tag) => (
              <span key={tag} style={{
                padding: '1px 7px', borderRadius: 10, fontSize: 11,
                background: c.blue + '18', border: `1px solid ${c.blue}33`, color: c.blue,
              }}>
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Topics */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
        {displayTopics.map((topic) => (
          <div key={topic.title} style={{ borderBottom: `1px solid ${c.bgSurface}0a` }}>
            <button
              onClick={() => setExpanded(expanded === topic.title ? null : topic.title)}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                width: '100%', padding: '10px 16px', background: 'transparent',
                border: 'none', cursor: 'pointer', textAlign: 'left',
              }}
            >
              <span style={{ color: c.textPrimary, fontSize: 13, fontWeight: 500 }}>{topic.title}</span>
              <span style={{ color: c.textMuted, fontSize: 11, transform: expanded === topic.title ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s' }}>▶</span>
            </button>

            {expanded === topic.title && (
              <div style={{ padding: '0 16px 12px' }}>
                <p style={{ color: c.textSecondary, fontSize: 12, lineHeight: 1.6, marginBottom: 10 }}>
                  {topic.description}
                </p>

                <div style={{ marginBottom: 10 }}>
                  <span style={{ color: c.textMuted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>Syntax</span>
                  <pre style={{
                    background: c.bgSurface, padding: '6px 10px', borderRadius: 4,
                    marginTop: 4, fontSize: 11, color: c.cyan, overflowX: 'auto',
                    fontFamily: 'monospace',
                  }}>
                    {topic.syntax}
                  </pre>
                </div>

                <div>
                  <span style={{ color: c.textMuted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>Examples</span>
                  {topic.examples.map((ex, i) => (
                    <pre key={i} style={{
                      background: c.bgSurface, padding: '8px 10px', borderRadius: 4,
                      marginTop: 4, fontSize: 11, color: c.textPrimary, overflowX: 'auto',
                      fontFamily: 'monospace', whiteSpace: 'pre-wrap',
                    }}>
                      {ex}
                    </pre>
                  ))}
                </div>

                {topic.links.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    {topic.links.map((link) => (
                      <a
                        key={link}
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: c.blue, fontSize: 11, display: 'block' }}
                      >
                        📎 TypeScript Docs →
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
