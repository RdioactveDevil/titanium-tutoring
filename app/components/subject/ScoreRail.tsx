'use client'
import { useState } from 'react'
import type { Subject } from '@/app/data/subjects/types'

// The row is drawn twice so it can slide by half its width and start again unnoticed.
export default function ScoreRail({ items }: { items: Subject['results']['items'] }) {
  const [paused, setPaused] = useState(false)
  const row = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} className={copy ? 'sj-copy' : undefined}>
      {items.map((r) => <li key={r.result + r.name}><b>{r.result}</b><span>{r.name}</span></li>)}
    </ul>
  )
  return (
    <>
      <div className={`sj-rail${paused ? ' is-paused' : ''}`}>
        <div>{row(false)}{row(true)}</div>
      </div>
      <button type="button" className="sj-pause" onClick={() => setPaused(!paused)}>
        {paused ? 'Play' : 'Pause'}<span className="tt-sr"> the moving scores</span>
      </button>
    </>
  )
}
