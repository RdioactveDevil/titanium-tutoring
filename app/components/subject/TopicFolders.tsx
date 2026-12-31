'use client'
import { useRef, useState } from 'react'
import type { Subject } from '@/app/data/subjects/types'

export default function TopicFolders({ folders }: { folders: Subject['topics']['folders'] }) {
  const [open, setOpen] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? folders.length - 1 : 0
    if (!step) return
    e.preventDefault()
    const next = (open + step) % folders.length
    setOpen(next)
    tabs.current[next]?.focus()
  }

  return (
    <div>
      <div className="sj-tabs" role="tablist" aria-label="Topics" onKeyDown={onKeyDown}>
        {folders.map((f, i) => (
          <button
            key={f.tab}
            ref={(el) => { tabs.current[i] = el }}
            type="button"
            role="tab"
            id={`topic-tab-${i}`}
            aria-controls={`topic-panel-${i}`}
            aria-selected={open === i}
            tabIndex={open === i ? 0 : -1}
            className={`sj-k${i}`}
            onClick={() => setOpen(i)}
          >
            {f.tab}
          </button>
        ))}
      </div>
      <div className="sj-panels">
        {folders.map((f, i) => (
          <div key={f.tab} role="tabpanel" id={`topic-panel-${i}`} aria-labelledby={`topic-tab-${i}`} className={`sj-k${i}${open === i ? ' on' : ''}`}>
            <h3>{f.title}</h3>
            <ul>{f.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        ))}
      </div>
    </div>
  )
}
