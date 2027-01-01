'use client'
import { useState } from 'react'
import { sections } from './sections'

export default function GuideTabs() {
  const [open, setOpen] = useState(0)
  const s = sections[open]
  return (
    <section className="tt-band-sky">
      <div className="tt-wrap tt-stack">
        <h2 className="tt-sr">The five sections</h2>
        <div className="tt-pills" role="group" aria-label="Choose a section">
          {sections.map((x, i) => <button key={x.key} type="button" aria-pressed={i === open} className={`tt-pill${i === open ? ' is-on' : ''}`} onClick={() => setOpen(i)}>{x.key}</button>)}
        </div>
        <div className="tt-topic">
          <div className="tt-topic-copy">
            <h3>{s.title}</h3>
            <p>{s.desc}</p>
            <ul>{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        </div>
      </div>
    </section>
  )
}
