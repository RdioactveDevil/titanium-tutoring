'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import { programs } from './data'

export default function ProgramTabs() {
  const [i, setI] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const p = programs[i]
  const move = (next: number) => {
    const n = (next + programs.length) % programs.length
    setI(n)
    tabs.current[n]?.focus()
  }
  return (
    <div className="m3-tabs">
      <div className="m3-tablist" role="tablist" aria-label="Programs" aria-orientation="vertical">
        {programs.map((prog, n) => (
          <button
            key={prog.href}
            ref={el => { tabs.current[n] = el }}
            role="tab"
            id={`tab-${n}`}
            aria-selected={i === n}
            aria-controls="program-panel"
            tabIndex={i === n ? 0 : -1}
            onClick={() => setI(n)}
            onKeyDown={e => {
              if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); move(n + 1) }
              if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); move(n - 1) }
            }}
          >
            {prog.name}
          </button>
        ))}
      </div>
      <div className="m3-panel" role="tabpanel" id="program-panel" aria-labelledby={`tab-${i}`}>
        <h3>{p.name}</h3>
        <p className="m3-panel-years">{p.years}</p>
        <p className="m3-panel-desc">{p.desc}</p>
        <Link href={p.href} className="mk-link">Read about {p.name.charAt(0).toLowerCase() + p.name.slice(1)}</Link>
      </div>
    </div>
  )
}
