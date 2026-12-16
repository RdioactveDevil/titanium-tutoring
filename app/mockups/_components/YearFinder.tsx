'use client'
import { useState } from 'react'
import Link from 'next/link'

const options = [
  { id: 'primary', label: 'Years 1–6', text: 'Weekly maths and English, with NAPLAN and early selective-entry preparation when it’s time.', href: '/programs/primary-school', cta: 'See the primary program' },
  { id: 'middle', label: 'Years 7–9', text: 'Maths, English and essay writing, plus HAST and scholarship classes for students sitting entry exams.', href: '/programs/middle-school', cta: 'See the middle school program' },
  { id: 'senior', label: 'Years 10–12', text: 'VCE and SACE subjects taught to the study design, with practice exams and feedback on every one.', href: '/programs/high-school', cta: 'See VCE and SACE tutoring' },
  { id: 'medicine', label: 'Applying for medicine', text: 'UCAT practice, mock MMI interviews and application planning with a current medical student.', href: '/programs/medical-school-admissions', cta: 'See medical admissions' },
]

export default function YearFinder() {
  const [picked, setPicked] = useState<string | null>(null)
  const choice = options.find(o => o.id === picked)
  return (
    <div className="mk-finder">
      <p id="finder-q" className="mk-finder-q">Where is your child at?</p>
      <div className="mk-finder-options" role="radiogroup" aria-labelledby="finder-q">
        {options.map(o => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={picked === o.id}
            className={picked === o.id ? 'is-on' : ''}
            onClick={() => setPicked(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div className="mk-finder-answer" aria-live="polite">
        {choice ? (
          <>
            <p>{choice.text}</p>
            <div className="mk-actions">
              <Link href={choice.href} className="mk-btn mk-btn-gold">{choice.cta}</Link>
              <Link href="/contact" className="mk-btn mk-btn-ghost">Book a call</Link>
            </div>
          </>
        ) : (
          <p className="mk-finder-hint">Pick one and we’ll show you where most students in that group start.</p>
        )}
      </div>
    </div>
  )
}
