import Link from 'next/link'
import type { Quote } from '@/app/data/programs/types'

export function ResultsBand({ heading, items }: { heading: string; items: { result: string; name: string }[] }) {
  return (
    <section className="tt-band-navy" id="results">
      <div className="tt-wrap tt-stack">
        <h2 className="tt-h2">{heading}</h2>
        <p className="tt-lead">From our published student and parent reviews. Names are shortened for privacy.</p>
        <ul className="tt-results">
          {items.map((r) => (
            <li key={r.name + r.result}><b>{r.result}</b><span>{r.name}</span></li>
          ))}
        </ul>
        <div><Link href="/results" className="tt-btn">See all results</Link></div>
      </div>
    </section>
  )
}

const reviewTones = ['navy', 'gold', 'sky']

export function Reviews({ heading, items }: { heading: string; items: Quote[] }) {
  return (
    <section className="tt-reviews">
      <div className="tt-wrap"><h2 className="tt-h2">{heading}</h2></div>
      <div className="tt-review-row" tabIndex={0} role="region" aria-label="Reviews">
        {items.map((r, i) => (
          <figure key={r.name + r.result} className={`tt-review tt-review-${reviewTones[i % reviewTones.length]}`}>
            <blockquote>{r.quote}</blockquote>
            <figcaption><b>{r.name}</b><span>{r.result}</span></figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

export function ClosingCall({ heading, body }: { heading: string; body: string }) {
  return (
    <section className="tt-closing">
      <div className="tt-wrap">
        <div>
          <h2 className="tt-h2">{heading}</h2>
          <p className="tt-lead">{body}</p>
        </div>
        <Link href="/contact" className="tt-btn tt-btn-navy">Book a free call</Link>
      </div>
    </section>
  )
}
