'use client'
import { useRef, useState } from 'react'
import Icon from './Icon'
import { subjects } from './data'

export default function Folders() {
  const [open, setOpen] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? subjects.length - 1 : 0
    if (!step) return
    e.preventDefault()
    const next = (open + step) % subjects.length
    setOpen(next)
    tabs.current[next]?.focus()
  }

  return (
    <div>
      <div className="mm-tabs" role="tablist" aria-label="Subjects" onKeyDown={onKeyDown}>
        {subjects.map((s, i) => (
          <button
            key={s.tab}
            ref={el => { tabs.current[i] = el }}
            type="button"
            role="tab"
            id={`mm-tab-${i}`}
            aria-controls={`mm-panel-${i}`}
            aria-selected={open === i}
            tabIndex={open === i ? 0 : -1}
            className={`mm-k${i}`}
            onClick={() => setOpen(i)}
          >
            {s.tab}
          </button>
        ))}
      </div>
      <div className="mm-panels">
        {subjects.map((s, i) => (
          <div key={s.tab} role="tabpanel" id={`mm-panel-${i}`} aria-labelledby={`mm-tab-${i}`} className={`mm-k${i}${open === i ? ' on' : ''}`}>
            <div className="mm-panel-head">
              <h3>{s.name}</h3>
              <span className="mm-pill">1.5 hour weekly class</span>
            </div>
            <ul className="mm-features">
              {s.features.map(f => (
                <li key={f.title}>
                  <span className="mm-icon"><Icon name={f.icon} /></span>
                  <div><h4>{f.title}</h4><p>{f.text}</p></div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
