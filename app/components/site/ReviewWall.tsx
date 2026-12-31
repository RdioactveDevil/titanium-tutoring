'use client'
import { useState } from 'react'
import { shortName, testimonials, type TestimonialCategory } from '@/app/data/testimonials'

const filters: { label: string; cats: TestimonialCategory[] }[] = [
  { label: 'All', cats: [] },
  { label: 'ATAR', cats: ['atar'] },
  { label: 'Medicine', cats: ['medical'] },
  { label: 'Selective entry', cats: ['selective'] },
  { label: 'Scholarships', cats: ['scholarship'] },
  { label: 'NAPLAN', cats: ['naplan'] },
  { label: 'Maths competitions', cats: ['amc', 'olympiad'] },
]
const tones = ['navy', 'sky', 'gold', 'sky']
const FIRST = 12

export default function ReviewWall() {
  const [on, setOn] = useState(0)
  const [all, setAll] = useState(false)
  const { cats } = filters[on]
  const shown = testimonials.filter((t) => !cats.length || cats.includes(t.cat))
  return (
    <>
      <div className="tt-pills" role="group" aria-label="Choose which reviews to show">
        {filters.map((f, i) => (
          <button key={f.label} type="button" className={`tt-pill${i === on ? ' is-on' : ''}`} aria-pressed={i === on} onClick={() => { setOn(i); setAll(false) }}>
            {f.label}
          </button>
        ))}
      </div>
      <div className="tt-wall">
        {shown.map((t, i) => (
          <figure key={t.name + t.badge + t.q.slice(0, 20)} className={`tt-review tt-review-${tones[i % tones.length]}`} hidden={!all && i >= FIRST}>
            <blockquote>{t.q}</blockquote>
            <figcaption><b>{t.badge.replace(' — ', ', ')}</b><span>{shortName(t)}{t.author === 'student' && t.name !== 'Undisclosed' ? ', student' : ''}</span></figcaption>
          </figure>
        ))}
      </div>
      {!all && shown.length > FIRST && (
        <div><button type="button" className="tt-btn tt-btn-navy" onClick={() => setAll(true)}>Show all {shown.length}</button></div>
      )}
    </>
  )
}
