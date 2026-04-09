import { useCallback } from 'react'
import { useStore } from '../store/useStore'
import { themes } from '../theme'

interface Props {
  direction: 'horizontal' | 'vertical'
  onResize: (delta: number) => void
}

export function Resizer({ direction, onResize }: Props) {
  const { appTheme } = useStore()
  const c = themes[appTheme]

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    let last = direction === 'horizontal' ? e.clientX : e.clientY

    const onMove = (e: MouseEvent) => {
      const pos = direction === 'horizontal' ? e.clientX : e.clientY
      onResize(pos - last)
      last = pos
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.body.style.cursor = direction === 'horizontal' ? 'col-resize' : 'row-resize'
    document.body.style.userSelect = 'none'
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [direction, onResize])

  const isH = direction === 'horizontal'

  return (
    <div
      onMouseDown={handleMouseDown}
      style={{
        flexShrink: 0,
        width: isH ? 4 : '100%',
        height: isH ? '100%' : 4,
        cursor: isH ? 'col-resize' : 'row-resize',
        background: c.border,
        opacity: 0.4,
        transition: 'opacity 0.15s, background 0.15s',
        zIndex: 10,
      }}
      onMouseEnter={(e) => {
        ;(e.currentTarget as HTMLDivElement).style.opacity = '1'
        ;(e.currentTarget as HTMLDivElement).style.background = c.blue
      }}
      onMouseLeave={(e) => {
        ;(e.currentTarget as HTMLDivElement).style.opacity = '0.4'
        ;(e.currentTarget as HTMLDivElement).style.background = c.border
      }}
    />
  )
}
